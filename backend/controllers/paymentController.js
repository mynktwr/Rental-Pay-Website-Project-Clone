const { z } = require('zod');
const crypto = require('crypto');
const prisma = require('../config/database');

// ==========================================
// 1. CREATE DEMO PAYMENT
// ==========================================

async function createPayment(req, res, next) {
  try {
    if (req.user.role !== 'TENANT') {
      return res.status(403).json({
        error: 'Only tenants can create rental payments.'
      });
    }

    const data = z.object({
      agreement_id: z.coerce.number().int().positive(),
      payment_type: z.enum([
        'RENT',
        'SECURITY_DEPOSIT',
        'VOLUNTARY_CONTRIBUTION'
      ]),
      amount: z.coerce.number().positive().optional()
    }).parse(req.body);

    const agreement = await prisma.rentalAgreement.findFirst({
      where: {
        id: data.agreement_id,
        tenant_id: req.user.id
      }
    });

    if (!agreement) {
      return res.status(404).json({
        error: 'Rental agreement not found.'
      });
    }

    if (agreement.status !== 'ACTIVE') {
      return res.status(400).json({
        error: 'Agreement must be active before payment.'
      });
    }

    let amount;
    let description;

    if (data.payment_type === 'RENT') {
      amount = Number(agreement.monthly_rent);
      description = 'Monthly Rent Payment';
    }

    if (data.payment_type === 'SECURITY_DEPOSIT') {
      amount = Number(agreement.security_deposit);
      description = 'Security Deposit Payment';

      if (amount <= 0) {
        return res.status(400).json({
          error: 'No security deposit is due for this agreement.'
        });
      }
    }

    if (data.payment_type === 'VOLUNTARY_CONTRIBUTION') {
      if (!data.amount || data.amount <= 0) {
        return res.status(400).json({
          error: 'Enter a valid voluntary contribution amount.'
        });
      }

      amount = data.amount;
      description = 'Optional Voluntary Contribution';
    }

    const payment = await prisma.payment.create({
      data: {
        user_id: req.user.id,
        agreement_id: agreement.id,
        payment_type: data.payment_type,
        amount,
        status: 'PENDING',
        payment_reference: `RP-PAY-${Date.now()}-${crypto.randomUUID()}`,
        payment_method: 'DEMO',
        description
      }
    });

    res.status(201).json({
      message: 'Demo payment created successfully.',
      payment
    });

  } catch (err) {
    next(err);
  }
}

// ==========================================
// 2. COMPLETE DEMO PAYMENT
// ==========================================

async function completeDemoPayment(req, res, next) {
  try {
    const paymentId = Number(req.params.id);

    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({
        error: 'Invalid payment ID.'
      });
    }

    const data = z.object({
      outcome: z.enum(['SUCCESS', 'FAILED'])
    }).parse(req.body);

    const payment = await prisma.payment.findFirst({
      where: {
        id: paymentId,
        user_id: req.user.id
      }
    });

    if (!payment) {
      return res.status(404).json({
        error: 'Payment not found.'
      });
    }

    if (payment.status !== 'PENDING') {
      return res.status(409).json({
        error: 'Payment has already been processed.'
      });
    }

    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: { status: data.outcome }
    });

    res.json({
      message: data.outcome === 'SUCCESS'
        ? 'Demo payment successful.'
        : 'Demo payment failed.',
      payment: updatedPayment
    });

  } catch (err) {
    next(err);
  }
}

// ==========================================
// 3. TENANT PAYMENT HISTORY
// ==========================================

async function getMyPayments(req, res, next) {
  try {
    const payments = await prisma.payment.findMany({
      where: { user_id: req.user.id },
      include: {
        agreement: {
          include: {
            property: {
              select: {
                title: true,
                address: true
              }
            }
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ payments });

  } catch (err) {
    next(err);
  }
}
// ==========================================
// 4. OWNER VIEW OWN PROPERTY PAYMENTS
// ==========================================

async function getOwnerPayments(req, res, next) {
  try {

    if (req.user.role !== 'OWNER') {
      return res.status(403).json({
        error: 'Owner access required.'
      });
    }

    const payments = await prisma.payment.findMany({

      where: {
        agreement: {
          is: {
            owner_id: req.user.id
          }
        }
      },

      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            email: true
          }
        },

        agreement: {
          include: {
            property: {
              select: {
                id: true,
                title: true,
                address: true
              }
            }
          }
        }
      },

      orderBy: {
        created_at: 'desc'
      }

    });

    res.json({ payments });

  } catch (err) {
    next(err);
  }
}
// ==========================================
// 4. ADMIN VIEW ALL PAYMENTS
// ==========================================

async function getAllPayments(req, res, next) {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({
        error: 'Admin access required.'
      });
    }

    const payments = await prisma.payment.findMany({
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            email: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ payments });

  } catch (err) {
    next(err);
  }
}

module.exports = {
  createPayment,
  completeDemoPayment,
  getMyPayments,
  getOwnerPayments,
  getAllPayments
};