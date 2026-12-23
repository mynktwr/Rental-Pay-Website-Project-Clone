const { z } = require('zod');
const crypto = require('crypto');
const prisma = require('../config/database');

const communities = [
  'Education Support',
  'Food & Hunger Relief',
  'Healthcare Support',
  'Environment & Nature',
  'Women & Child Welfare',
];

const donationSchema = z.object({
  donor_name: z.string().trim().min(2).max(120).optional(),
  amount: z.coerce.number()
    .positive('Donation amount must be greater than 0.')
    .max(1000000, 'Donation amount is too large.'),
  community_name: z.enum(communities, {
    errorMap: () => ({ message: 'Please select a valid community.' }),
  }),
});

async function createDonation(req, res, next) {
  try {
    const data = donationSchema.parse(req.body);

    const payment_reference =
      `RP-DON-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const donation = await prisma.donation.create({
      data: {
        user_id: req.user ? req.user.id : null,
        donor_name: data.donor_name || req.user?.full_name || 'Kind Supporter',
        community_name: data.community_name,
        amount: data.amount,
        payment_reference,
        status: 'COMPLETED',
      },
    });

    res.status(201).json({
      message: 'Thank you for your donation!',
      donation,
    });
  } catch (err) {
    next(err);
  }
}

async function getDonations(_req, res, next) {
  try {
    const donations = await prisma.donation.findMany({
      orderBy: { created_at: 'desc' },
      take: 20,
    });

    res.json({ donations });
  } catch (err) {
    next(err);
  }
}

module.exports = { createDonation, getDonations };