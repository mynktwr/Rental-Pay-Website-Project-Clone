const { z } = require('zod');
const prisma = require('../config/database');

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).optional(),
  phone: z.string().trim().optional(),
});

async function getProfile(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone: true,
        role: true,
        created_at: true,
      },
    });

    res.json({ user });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = updateProfileSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: {
        id: true,
        full_name: true,
        email: true,
        phone: true,
        role: true,
        created_at: true,
      },
    });

    res.json({ message: 'Profile updated.', user });
  } catch (err) {
    next(err);
  }
}

// Get registered tenants for Owner's rental agreement form
async function getTenants(req, res, next) {
  try {
    const tenants = await prisma.user.findMany({
      where: { role: 'TENANT' },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone: true,
      },
      orderBy: { full_name: 'asc' },
    });

    res.json({ tenants });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  getTenants,
};