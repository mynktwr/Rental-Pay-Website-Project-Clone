const { z } = require('zod');
const prisma = require('../config/database');
const fs = require('fs');
const path = require('path');

const institutionCategories = [
  'Education Support',
  'Food & Hunger Relief',
  'Healthcare Support',
  'Environment & Nature',
  'Women & Child Welfare',
];

const registrationSchema = z.object({
  institution_name: z.string().trim().min(3).max(180),
  category: z.enum(institutionCategories),
  registration_number: z.string().trim().max(120).optional().or(z.literal('')),
  address: z.string().trim().min(10),
  purpose: z.string().trim().min(10),
  contact_person: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(30),
  website: z.string().trim().max(255).optional().or(z.literal('')),
});

async function registerInstitution(req, res, next) {
  try {
    if (!req.user) {
      return res.status(403).json({
        message: 'Only institution applicants can submit registration.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: 'Institution registration document is required.',
      });
    }

    const data = registrationSchema.parse(req.body);

    const registrationNumber = data.registration_number || null;

    if (registrationNumber) {
      const existing = await prisma.institution.findUnique({
        where: { registration_number: registrationNumber },
      });

      if (existing) {
        return res.status(409).json({
          message: 'This registration number is already submitted.',
        });
      }
    }

    const institution = await prisma.institution.create({
      data: {
        institution_name: data.institution_name,
        category: data.category,
        registration_number: registrationNumber,
        address: data.address,
        purpose: data.purpose,
        contact_person: data.contact_person,
        email: data.email,
        phone: data.phone,
        website: data.website || null,
        document_url: req.file.filename,
        submitted_by_user_id: req.user.id,
        status: 'PENDING',
      },
    });

    res.status(201).json({
      message: 'Institution registration submitted for Admin verification.',
      institution,
    });
  } catch (err) {
    if (req.file) {
      const fs = require('fs');
      const path = require('path');
     const filePath = path.join(
        __dirname,
        '..',
        'private_uploads',
        'institutions',
        req.file.filename
      );
      fs.promises.unlink(filePath).catch(() => {});
    }
    next(err);
  }
}

async function getApprovedInstitutions(_req, res, next) {
  try {
    const institutions = await prisma.institution.findMany({
      where: { status: 'APPROVED' },
      select: {
        id: true,
        institution_name: true,
        category: true,
        address: true,
        purpose: true,
        status: true,
        verified_at: true,
      },
      orderBy: { institution_name: 'asc' },
    });

    res.json({ institutions });
  } catch (err) {
    next(err);
  }
}

async function getPendingInstitutions(_req, res, next) {
  try {
    const institutions = await prisma.institution.findMany({
      where: { status: 'PENDING' },
      include: {
        submitted_by: {
          select: {
            id: true,
            full_name: true,
            email: true,
          },
        },
      },
      orderBy: { created_at: 'asc' },
    });

    res.json({ institutions });
  } catch (err) {
    next(err);
  }
}

async function getAllInstitutions(_req, res, next) {
  try {
    const institutions = await prisma.institution.findMany({
      include: {
        submitted_by: {
          select: {
            id: true,
            full_name: true,
            email: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    res.json({ institutions });
  } catch (err) {
    next(err);
  }
}

async function approveInstitution(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid institution ID.' });
    }

    const institution = await prisma.institution.findUnique({
      where: { id },
    });

    if (!institution) {
      return res.status(404).json({
        message: 'Institution not found.',
      });
    }

    if (institution.status !== 'PENDING') {
      return res.status(409).json({
        message: 'Only pending institutions can be approved.',
      });
    }

    const updated = await prisma.institution.update({
      where: { id },
      data: {
        status: 'APPROVED',
        verified_at: new Date(),
        admin_note: null,
      },
    });

    res.json({
      message: 'Institution approved successfully.',
      institution: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function rejectInstitution(req, res, next) {
  try {
    const id = Number(req.params.id);

    const noteSchema = z.object({
      admin_note: z.string().trim().min(3).max(1000),
    });

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid institution ID.' });
    }

    const { admin_note } = noteSchema.parse(req.body);

    const institution = await prisma.institution.findUnique({
      where: { id },
    });

    if (!institution) {
      return res.status(404).json({
        message: 'Institution not found.',
      });
    }

    if (institution.status !== 'PENDING') {
      return res.status(409).json({
        message: 'Only pending institutions can be rejected.',
      });
    }

    const updated = await prisma.institution.update({
      where: { id },
      data: {
        status: 'REJECTED',
        admin_note,
        verified_at: null,
      },
    });

    res.json({
      message: 'Institution rejected.',
      institution: updated,
    });
  } catch (err) {
    next(err);
  }
}
async function downloadInstitutionDocument(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'Invalid institution ID.',
      });
    }

    const institution = await prisma.institution.findUnique({
      where: { id },
      select: {
        id: true,
        institution_name: true,
        document_url: true,
      },
    });

    if (!institution || !institution.document_url) {
      return res.status(404).json({
        message: 'Institution document not found.',
      });
    }

    // Only the stored filename is accepted.
    const filename = path.basename(institution.document_url);

    const uploadDirectory = path.resolve(
      __dirname,
      '..',
      'private_uploads',
      'institutions'
    );

    const filePath = path.resolve(uploadDirectory, filename);

    if (!filePath.startsWith(uploadDirectory + path.sep)) {
      return res.status(400).json({
        message: 'Invalid document path.',
      });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'Document file is missing from server storage.',
      });
    }

    res.download(
      filePath,
      `${institution.institution_name}-registration-document${path.extname(filename)}`
    );

  } catch (error) {
    next(error);
  }
}
async function deleteInstitution(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'Invalid institution ID.',
      });
    }

    const institution = await prisma.institution.findUnique({
      where: { id },
    });

    if (!institution) {
      return res.status(404).json({
        message: 'Institution not found.',
      });
    }

    // Donation records check
    const donationCount = await prisma.donation.count({
      where: { institution_id: id },
    });

    if (donationCount > 0) {
      return res.status(409).json({
        message: 'Cannot delete institution because donation records exist.',
      });
    }

    // Delete institution from database
    await prisma.institution.delete({
      where: { id },
    });

    // Delete its private document from storage
    if (institution.document_url) {
      const filename = path.basename(institution.document_url);

      const uploadDirectory = path.resolve(
        __dirname,
        '..',
        'private_uploads',
        'institutions'
      );

      const filePath = path.resolve(uploadDirectory, filename);

      if (filePath.startsWith(uploadDirectory + path.sep)) {
        await fs.promises.unlink(filePath).catch(() => {});
      }
    }

    res.json({
      message: 'Institution deleted successfully.',
    });

  } catch (err) {
    next(err);
  }
}
module.exports = {
  registerInstitution,
  getApprovedInstitutions,
  getPendingInstitutions,
  getAllInstitutions,
  approveInstitution,
  rejectInstitution,
  downloadInstitutionDocument,
  deleteInstitution,
};