const { z } = require('zod');
const prisma = require('../config/database');

const agreementSchema = z.object({
  property_id: z.coerce.number().int().positive(),
  tenant_id: z.coerce.number().int().positive(),
  security_deposit: z.coerce.number().min(0).default(0),
  start_date: z.coerce.date(),
  end_date: z.coerce.date(),
  terms: z.string().optional(),
}).refine(data => data.end_date > data.start_date, {
  message: 'End date must be after start date.',
});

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
};