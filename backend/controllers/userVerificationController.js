const prisma = require('../config/database');
const fs = require('fs');
const path = require('path');
const { z } = require('zod');

const uploadDirectory = path.resolve(
  __dirname,
  '..',
  'private_uploads',
  'user-verifications'
);

// Owner / Tenant document upload
async function submitVerification(req, res, next) {
  try {
    if (!req.user || !['OWNER', 'TENANT'].includes(req.user.role)) {
      return res.status(403).json({
        message: 'Only Owners and Tenants can submit verification.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: 'Please upload a verification document.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({
        message: 'User not found.',
      });
    }

    if (
      user.verification_status === 'PENDING' ||
      user.verification_status === 'APPROVED'
    ) {
      return res.status(409).json({
        message: 'A pending or approved verification already exists.',
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        verification_document_url: req.file.filename,
        verification_status: 'PENDING',
        verification_note: null,
        verified_at: null,
      },
      select: {
        id: true,
        full_name: true,
        verification_status: true,
      },
    });

    // Remove the previous rejected document after successful replacement.
    if (user.verification_document_url) {
      const oldFilename = path.basename(user.verification_document_url);
      const oldPath = path.resolve(uploadDirectory, oldFilename);

      if (oldPath.startsWith(uploadDirectory + path.sep)) {
        await fs.promises.unlink(oldPath).catch(() => {});
      }
    }

    res.status(201).json({
      message: 'Verification document submitted for Admin review.',
      user: updatedUser,
    });
  } catch (err) {
    if (req.file) {
      const filePath = path.resolve(uploadDirectory, req.file.filename);
      await fs.promises.unlink(filePath).catch(() => {});
    }
    next(err);
  }
}

// User checks own verification status
async function getMyVerification(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        full_name: true,
        role: true,
        verification_status: true,
        verification_note: true,
        verified_at: true,
        created_at: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: 'User not found.',
      });
    }

    res.json({ verification: user });
  } catch (err) {
    next(err);
  }
}

// Admin: pending verification list
async function getPendingVerifications(_req, res, next) {
  try {
    const users = await prisma.user.findMany({
      where: {
        role: { in: ['OWNER', 'TENANT'] },
        verification_status: 'PENDING',
      },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone: true,
        role: true,
        verification_status: true,
        created_at: true,
      },
      orderBy: { created_at: 'asc' },
    });

    res.json({ users });
  } catch (err) {
    next(err);
  }
}

// Admin: all verification records
async function getAllVerifications(_req, res, next) {
  try {
    const users = await prisma.user.findMany({
      where: {
        role: { in: ['OWNER', 'TENANT'] },
        verification_status: { not: 'NOT_SUBMITTED' },
      },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone: true,
        role: true,
        verification_status: true,
        verification_note: true,
        verified_at: true,
        created_at: true,
      },
      orderBy: { created_at: 'desc' },
    });

    res.json({ users });
  } catch (err) {
    next(err);
  }
}

// Admin: securely download verification document
async function downloadVerificationDocument(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'Invalid user ID.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        full_name: true,
        verification_document_url: true,
      },
    });

    if (!user || !user.verification_document_url) {
      return res.status(404).json({
        message: 'Verification document not found.',
      });
    }

    const filename = path.basename(user.verification_document_url);
    const filePath = path.resolve(uploadDirectory, filename);

    if (!filePath.startsWith(uploadDirectory + path.sep)) {
      return res.status(400).json({
        message: 'Invalid document path.',
      });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'Verification document is missing from storage.',
      });
    }

    res.download(
      filePath,
      `user-${user.id}-verification${path.extname(filename)}`
    );
  } catch (err) {
    next(err);
  }
}

// Admin: approve verification
async function approveVerification(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'Invalid user ID.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user || !['OWNER', 'TENANT'].includes(user.role)) {
      return res.status(404).json({
        message: 'Owner or Tenant not found.',
      });
    }

    if (
      user.verification_status !== 'PENDING' ||
      !user.verification_document_url
    ) {
      return res.status(409).json({
        message: 'Only pending verification requests can be approved.',
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        verification_status: 'APPROVED',
        verification_note: null,
        verified_at: new Date(),
      },
      select: {
        id: true,
        full_name: true,
        verification_status: true,
        verified_at: true,
      },
    });

    res.json({
      message: 'User verification approved successfully.',
      user: updatedUser,
    });
  } catch (err) {
    next(err);
  }
}

// Admin: reject verification
async function rejectVerification(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: 'Invalid user ID.',
      });
    }

    const schema = z.object({
      verification_note: z.string().trim().min(3).max(1000),
    });

    const { verification_note } = schema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user || !['OWNER', 'TENANT'].includes(user.role)) {
      return res.status(404).json({
        message: 'Owner or Tenant not found.',
      });
    }

    if (user.verification_status !== 'PENDING') {
      return res.status(409).json({
        message: 'Only pending verification requests can be rejected.',
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        verification_status: 'REJECTED',
        verification_note,
        verified_at: null,
      },
      select: {
        id: true,
        full_name: true,
        verification_status: true,
        verification_note: true,
      },
    });

    res.json({
      message: 'User verification rejected.',
      user: updatedUser,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  submitVerification,
  getMyVerification,
  getPendingVerifications,
  getAllVerifications,
  downloadVerificationDocument,
  approveVerification,
  rejectVerification,
};