const { z } = require('zod');
const prisma = require('../config/database');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const agreementSchema = z.object({
  property_id: z.coerce.number().int().positive(),
  tenant_id: z.coerce.number().int().positive(),

  security_deposit: z.coerce.number().min(0).default(0),

  start_date: z.coerce.date(),
  end_date: z.coerce.date(),

  terms: z.string().optional(),

  purpose: z.string().default('Residential'),
  rent_due_day: z.coerce.number().int().min(1).max(31).default(5),
  notice_period_days: z.coerce.number().int().min(1).default(30),

  maintenance_terms: z.string().optional(),
  utilities_terms: z.string().optional(),
  occupants: z.string().optional(),

  owner_address: z.string().optional(),
  tenant_address: z.string().optional(),
  execution_city: z.string().optional(),

  witness1_name: z.string().optional(),
  witness1_address: z.string().optional(),
  witness2_name: z.string().optional(),
  witness2_address: z.string().optional(),
}).refine(data => data.end_date > data.start_date, {
  message: 'End date must be after start date.',
});
// =====================================================
// SAVE RENTAL AGREEMENT DIGITAL SIGNATURE
// =====================================================

async function saveAgreementSignature(req, res, next) {
  let filePath;

  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: 'Invalid agreement ID.'
      });
    }

    const { signature } = z.object({
      signature: z.string().min(1)
    }).parse(req.body);

    const existing = await prisma.rentalAgreement.findUnique({
      where: { id }
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Agreement not found.'
      });
    }

    const isOwner = existing.owner_id === req.user.id;
    const isTenant = existing.tenant_id === req.user.id;

    if (!isOwner && !isTenant) {
      return res.status(403).json({
        error: 'You are not authorized to sign this agreement.'
      });
    }

    if (isOwner && existing.owner_signature) {
      return res.status(409).json({
        error: 'Owner signature is already saved.'
      });
    }

    if (isTenant && existing.tenant_signature) {
      return res.status(409).json({
        error: 'Tenant signature is already saved.'
      });
    }

    const match = signature.match(
      /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/
    );

    if (!match) {
      return res.status(400).json({
        error: 'Invalid signature image.'
      });
    }

    const imageBuffer = Buffer.from(match[1], 'base64');

    if (
      imageBuffer.length === 0 ||
      imageBuffer.length > 2 * 1024 * 1024
    ) {
      return res.status(400).json({
        error: 'Signature image size is invalid.'
      });
    }

    const signatureDir = path.join(
      __dirname,
      '..',
      'private_uploads',
      'signatures'
    );

    fs.mkdirSync(signatureDir, { recursive: true });

    const filename = `${crypto.randomUUID()}.png`;

    filePath = path.join(signatureDir, filename);

    fs.writeFileSync(filePath, imageBuffer, { flag: 'wx' });

    const relativePath = `signatures/${filename}`;

    const agreement = await prisma.rentalAgreement.update({
      where: { id },

      data: isOwner
        ? {
            owner_signature: relativePath,
            owner_signed_at: new Date()
          }
        : {
            tenant_signature: relativePath,
            tenant_signed_at: new Date()
          }
    });

    res.json({
      message: 'Signature saved successfully.',
      agreement
    });

  } catch (err) {

    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    next(err);
  }
}
async function createAgreement(req, res, next) {
  try {
    if (!['OWNER', 'ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only owners can create agreements.' });
    }

    const data = agreementSchema.parse(req.body);

    const property = await prisma.property.findUnique({
      where: { id: data.property_id },
    });

    if (!property) {
      return res.status(404).json({ error: 'Property not found.' });
    }

    if (req.user.role !== 'ADMIN' && property.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'You do not own this property.' });
    }

    const tenant = await prisma.user.findUnique({
      where: { id: data.tenant_id },
    });

    if (!tenant || tenant.role !== 'TENANT') {
      return res.status(404).json({ error: 'Valid tenant not found.' });
    }

    const agreement = await prisma.rentalAgreement.create({
      data: {
        property_id: property.id,
        owner_id: property.owner_id,
        tenant_id: tenant.id,
        monthly_rent: property.monthly_rent,
        security_deposit: data.security_deposit,
        start_date: data.start_date,
        end_date: data.end_date,
        terms: data.terms || null,
        purpose: data.purpose,
        rent_due_day: data.rent_due_day,
        notice_period_days: data.notice_period_days,
        maintenance_terms: data.maintenance_terms || null,
        utilities_terms: data.utilities_terms || null,
        occupants: data.occupants || null,
        owner_address: data.owner_address || null,
        tenant_address: data.tenant_address || null,
        execution_city: data.execution_city || null,
        witness1_name: data.witness1_name || null,
        witness1_address: data.witness1_address || null,
        witness2_name: data.witness2_name || null,
        witness2_address: data.witness2_address || null,
      },
      include: {
        property: true,
        owner: { select: { id: true, full_name: true, email: true } },
        tenant: { select: { id: true, full_name: true, email: true } },
      },
    });

    res.status(201).json({
      message: 'Rental agreement created successfully.',
      agreement,
    });
  } catch (err) {
    next(err);
  }
}

async function getMyAgreements(req, res, next) {
  try {
    const agreements = await prisma.rentalAgreement.findMany({
      where: { tenant_id: req.user.id },
      include: {
        property: true,
        owner: { select: { id: true, full_name: true, email: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    res.json({ agreements });
  } catch (err) {
    next(err);
  }
}

async function getOwnerAgreements(req, res, next) {
  try {
    const where = req.user.role === 'ADMIN'
      ? {}
      : { owner_id: req.user.id };

    const agreements = await prisma.rentalAgreement.findMany({
      where,
      include: {
        property: true,
        tenant: { select: { id: true, full_name: true, email: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    res.json({ agreements });
  } catch (err) {
    next(err);
  }
}

async function updateAgreementStatus(req, res, next) {
  try {
    const id = Number(req.params.id);

    const { status } = z.object({
      status: z.enum(['ACTIVE', 'COMPLETED', 'CANCELLED']),
    }).parse(req.body);

    const existing = await prisma.rentalAgreement.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Agreement not found.' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isOwner = existing.owner_id === req.user.id;
    const isTenant = existing.tenant_id === req.user.id;

    if (isTenant && !isAdmin) {
      if (existing.status !== 'PENDING' || status !== 'ACTIVE') {
        return res.status(403).json({
          error: 'Tenant can only accept a pending agreement.',
        });
      }
    } else if (isOwner && !isAdmin) {
      if (!['ACTIVE', 'PENDING'].includes(existing.status) ||
          !['COMPLETED', 'CANCELLED'].includes(status)) {
        return res.status(403).json({
          error: 'Owner cannot perform this status change.',
        });
      }
    } else if (!isAdmin) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const agreement = await prisma.rentalAgreement.update({
      where: { id },
      data: { status },
    });

    res.json({
      message: 'Agreement status updated.',
      agreement,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createAgreement,
  getMyAgreements,
  getOwnerAgreements,
  updateAgreementStatus,
  saveAgreementSignature
};