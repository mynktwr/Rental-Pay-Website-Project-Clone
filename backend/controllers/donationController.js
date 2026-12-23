const { z } = require('zod');
const crypto = require('crypto');
const prisma = require('../config/database');

const donationSchema = z.object({
  donor_name: z.string().trim().min(2).max(120).optional(),
  amount: z.coerce.number()
    .positive('Donation amount must be greater than 0.')
    .max(1000000, 'Donation amount is too large.'),
  institution_id: z.coerce.number().int().positive(),
});

async function createDonation(req, res, next) {
  try {
    const data = donationSchema.parse(req.body);

    const institution = await prisma.institution.findFirst({
      where: {
        id: data.institution_id,
        status: 'APPROVED',
      },
    });

    if (!institution) {
      return res.status(400).json({
        message: 'Selected institution is not approved or does not exist.',
      });
    }

    const payment_reference =
      `RP-DON-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const donation = await prisma.donation.create({
      data: {
        user_id: req.user ? req.user.id : null,
        institution_id: institution.id,
        donor_name: data.donor_name || req.user?.full_name || 'Kind Supporter',
        community_name: institution.category,
        amount: data.amount,
        payment_reference,
        status: 'COMPLETED',
      },
      include: {
        institution: {
          select: {
            id: true,
            institution_name: true,
            category: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Demo donation record created successfully.',
      donation,
      disclaimer: 'Academic demo only. No actual money was collected or transferred.',
    });
  } catch (err) {
    next(err);
  }
}

async function getDonations(_req, res, next) {
  try {
    const donations = await prisma.donation.findMany({
      include: {
        institution: {
          select: {
            institution_name: true,
            category: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: 20,
    });

    res.json({ donations });
  } catch (err) {
    next(err);
  }
}

// ADMIN: Donation statistics and reports
async function getDonationReport(req, res, next) {
  try {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({
        message: 'Admin access required.',
      });
    }

    const donations = await prisma.donation.findMany({
      include: {
        institution: {
          select: {
            id: true,
            institution_name: true,
            category: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const totalDonations = donations.length;

    const totalAmount = donations.reduce(
      (sum, donation) => sum + Number(donation.amount),
      0
    );

    const uniqueDonors = new Set(
      donations
        .filter(donation => donation.user_id !== null)
        .map(donation => donation.user_id)
    );

    const categoryMap = {};
    const institutionMap = {};

    donations.forEach(donation => {
      const category =
        donation.institution?.category ||
        donation.community_name ||
        'Uncategorized';

      const institutionName =
        donation.institution?.institution_name ||
        'Institution unavailable';

      if (!categoryMap[category]) {
        categoryMap[category] = {
          category,
          total_donations: 0,
          total_amount: 0,
        };
      }

      categoryMap[category].total_donations += 1;
      categoryMap[category].total_amount += Number(donation.amount);

      const institutionId =
        donation.institution?.id || 'unknown';

      if (!institutionMap[institutionId]) {
        institutionMap[institutionId] = {
          institution_id: institutionId,
          institution_name: institutionName,
          category,
          total_donations: 0,
          total_amount: 0,
        };
      }

      institutionMap[institutionId].total_donations += 1;
      institutionMap[institutionId].total_amount += Number(donation.amount);
    });

    res.json({
      report: {
        total_donations: totalDonations,
        total_amount: Number(totalAmount.toFixed(2)),
        total_registered_student_donors: uniqueDonors.size,
        total_guest_donations: donations.filter(
          donation => donation.user_id === null
        ).length,
        category_wise: Object.values(categoryMap),
        institution_wise: Object.values(institutionMap),
      },
    });
  } catch (err) {
    next(err);
  }
}

// ADMIN: Complete student-wise donation history
async function getStudentDonationList(req, res, next) {
  try {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({
        message: 'Admin access required.',
      });
    }

    const donations = await prisma.donation.findMany({
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            email: true,
          },
        },
        institution: {
          select: {
            id: true,
            institution_name: true,
            category: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    res.json({
      donations: donations.map(donation => ({
        id: donation.id,
        student_id: donation.user?.id || null,
        student_name: donation.user?.full_name || donation.donor_name || 'Guest Donor',
        student_email: donation.user?.email || 'Guest Donation',
        institution_name:
          donation.institution?.institution_name || 'Institution unavailable',
        category:
          donation.institution?.category ||
          donation.community_name ||
          'Uncategorized',
        amount: Number(donation.amount),
        payment_reference: donation.payment_reference,
        status: donation.status,
        created_at: donation.created_at,
        donor_type: donation.user_id ? 'REGISTERED USER' : 'GUEST',
      })),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createDonation,
  getDonations,
  getDonationReport,
  getStudentDonationList,
};