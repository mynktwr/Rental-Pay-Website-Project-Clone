const prisma = require('../config/database');

// Create Support Ticket
exports.createTicket = async (req, res) => {
  try {
    const { subject, category, description } = req.body;

    if (!subject || !description) {
      return res.status(400).json({
        success: false,
        message: 'Subject and description are required',
      });
    }

    const allowedCategories = [
      'RENTAL_ISSUE',
      'PAYMENT_ISSUE',
      'PROPERTY_ISSUE',
      'ACCOUNT_ISSUE',
      'TECHNICAL_ISSUE',
      'OTHER',
    ];

    const selectedCategory = category || 'OTHER';

    if (!allowedCategories.includes(selectedCategory)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid support category',
      });
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        ticket_number: `RP-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        user_id: req.user.id,
        subject: subject.trim(),
        category: selectedCategory,
        description: description.trim(),
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Support ticket created successfully',
      ticket,
    });
  } catch (error) {
    console.error('Create support ticket error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to create support ticket',
    });
  }
};

// Get logged-in user's tickets
exports.getMyTickets = async (req, res) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { user_id: req.user.id },
      orderBy: { created_at: 'desc' },
    });

    return res.json({ success: true, tickets });
  } catch (error) {
    console.error('Get my tickets error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to fetch support tickets',
    });
  }
};

// Admin: Get all tickets
exports.getAllTickets = async (req, res) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      include: {
        creator: {
          select: { id: true, full_name: true, email: true, phone: true },
        },
        assigned_admin: {
          select: { id: true, full_name: true, email: true },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return res.json({ success: true, tickets });
  } catch (error) {
    console.error('Get all support tickets error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to fetch all tickets',
    });
  }
};

// Admin: Update ticket status and reply
exports.updateTicket = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const { status, admin_reply } = req.body;

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      });
    }

    const allowedStatuses = [
      'OPEN',
      'IN_PROGRESS',
      'RESOLVED',
      'CLOSED',
    ];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket status',
      });
    }

    const existing = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found',
      });
    }

    const data = {};

    if (status) {
      data.status = status;
      data.resolved_at = status === 'RESOLVED' ? new Date() : null;
    }

    if (typeof admin_reply === 'string') {
      data.admin_reply = admin_reply.trim();
    }

    const ticket = await prisma.supportTicket.update({
      where: { id: ticketId },
      data,
    });

    return res.json({
      success: true,
      message: 'Support ticket updated successfully',
      ticket,
    });
  } catch (error) {
    console.error('Update support ticket error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to update support ticket',
    });
  }
};
// Get complete conversation history of a ticket
exports.getReplies = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      });
    }

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found',
      });
    }

    // Only ticket creator and Admin can view replies
    if (req.user.role !== 'ADMIN' && ticket.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const replies = await prisma.supportReply.findMany({
      where: { ticket_id: ticketId },
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            role: true,
          },
        },
      },
      orderBy: { created_at: 'asc' },
    });

    return res.json({
      success: true,
      replies,
    });
  } catch (error) {
    console.error('Get support replies error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to fetch replies',
    });
  }
};


// Add reply to a support ticket
exports.addReply = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const message =
      typeof req.body.message === 'string'
        ? req.body.message.trim()
        : '';

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      });
    }

    if (!message || message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: 'Message is required and must be under 5000 characters',
      });
    }

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found',
      });
    }

    // Only ticket creator and Admin can reply
    if (req.user.role !== 'ADMIN' && ticket.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    if (ticket.status === 'CLOSED') {
      return res.status(400).json({
        success: false,
        message: 'This ticket is closed',
      });
    }

    const reply = await prisma.supportReply.create({
      data: {
        ticket_id: ticketId,
        user_id: req.user.id,
        message,
      },
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            role: true,
          },
        },
      },
    });

    // When Admin replies, assign the ticket to that Admin
    if (req.user.role === 'ADMIN') {
      await prisma.supportTicket.update({
        where: { id: ticketId },
        data: {
          assigned_to: req.user.id,
          status: ticket.status === 'OPEN' ? 'IN_PROGRESS' : ticket.status,
        },
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Reply added successfully',
      reply,
    });
  } catch (error) {
    console.error('Add support reply error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to add reply',
    });
  }
};