const { z } = require('zod');
const prisma = require('../config/database');

// Send a message
async function sendMessage(req, res, next) {
  try {
    const propertyId = Number(req.params.propertyId);

    const data = z.object({
      receiver_id: z.coerce.number().int().positive(),
      message: z.string().trim().min(1).max(5000),
    }).parse(req.body);

    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      return res.status(400).json({ error: 'Invalid property ID.' });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) {
      return res.status(404).json({ error: 'Property not found.' });
    }

    const senderId = req.user.id;
    const receiverId = data.receiver_id;

    if (senderId === receiverId) {
      return res.status(400).json({ error: 'You cannot message yourself.' });
    }

    // Only Owner and Tenant can use messaging.
    if (!['OWNER', 'TENANT'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Messaging is not allowed for this role.' });
    }

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, role: true },
    });

    if (!receiver) {
      return res.status(404).json({ error: 'Receiver not found.' });
    }

    // Tenant can message only the actual property owner.
    if (req.user.role === 'TENANT') {
      if (
        receiver.role !== 'OWNER' ||
        receiver.id !== property.owner_id
      ) {
        return res.status(403).json({
          error: 'Tenant can only message this property owner.',
        });
      }
    }

    // Owner can reply only to a tenant who has already started
    // a conversation about this property.
    if (req.user.role === 'OWNER') {
      if (
        property.owner_id !== senderId ||
        receiver.role !== 'TENANT'
      ) {
        return res.status(403).json({
          error: 'Invalid owner-tenant conversation.',
        });
      }

      const existingConversation = await prisma.message.findFirst({
        where: {
          property_id: propertyId,
          OR: [
            { sender_id: receiverId, receiver_id: senderId },
            { sender_id: senderId, receiver_id: receiverId },
          ],
        },
      });

      if (!existingConversation) {
        return res.status(403).json({
          error: 'The tenant must start the conversation first.',
        });
      }
    }

    const message = await prisma.message.create({
      data: {
        sender_id: senderId,
        receiver_id: receiverId,
        property_id: propertyId,
        message: data.message,
      },
      include: {
        sender: { select: { id: true, full_name: true, role: true } },
        receiver: { select: { id: true, full_name: true, role: true } },
      },
    });

    res.status(201).json({
      message: 'Message sent successfully.',
      data: message,
    });
  } catch (err) {
    next(err);
  }
}

// Get conversation between Owner and Tenant
async function getConversation(req, res, next) {
  try {
    const propertyId = Number(req.params.propertyId);
    const otherUserId = Number(req.params.userId);
    const currentUserId = req.user.id;

    if (
      !Number.isInteger(propertyId) ||
      propertyId <= 0 ||
      !Number.isInteger(otherUserId) ||
      otherUserId <= 0
    ) {
      return res.status(400).json({ error: 'Invalid conversation details.' });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, owner_id: true, title: true },
    });

    if (!property) {
      return res.status(404).json({ error: 'Property not found.' });
    }

    const isOwner = property.owner_id === currentUserId;

    if (
      (isOwner && req.user.role !== 'OWNER') ||
      (!isOwner && req.user.role !== 'TENANT')
    ) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const tenantId = isOwner ? otherUserId : currentUserId;

    if (isOwner && tenantId === currentUserId) {
      return res.status(400).json({ error: 'Invalid tenant.' });
    }

    const conversationExists = await prisma.message.findFirst({
      where: {
        property_id: propertyId,
        OR: [
          { sender_id: currentUserId, receiver_id: otherUserId },
          { sender_id: otherUserId, receiver_id: currentUserId },
        ],
      },
    });

    if (!conversationExists) {
      return res.json({ messages: [], property });
    }

    // Mark received messages as read.
    await prisma.message.updateMany({
      where: {
        property_id: propertyId,
        sender_id: otherUserId,
        receiver_id: currentUserId,
        is_read: false,
      },
      data: { is_read: true },
    });

    const messages = await prisma.message.findMany({
      where: {
        property_id: propertyId,
        OR: [
          { sender_id: currentUserId, receiver_id: otherUserId },
          { sender_id: otherUserId, receiver_id: currentUserId },
        ],
      },
      include: {
        sender: { select: { id: true, full_name: true, role: true } },
        receiver: { select: { id: true, full_name: true, role: true } },
      },
      orderBy: { created_at: 'asc' },
    });

    res.json({ messages, property });
  } catch (err) {
    next(err);
  }
}

// List conversations for logged-in user
async function getConversations(req, res, next) {
  try {
    if (!['OWNER', 'TENANT'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { sender_id: req.user.id },
          { receiver_id: req.user.id },
        ],
      },
      include: {
        sender: { select: { id: true, full_name: true } },
        receiver: { select: { id: true, full_name: true } },
        property: { select: { id: true, title: true, address: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    const conversations = [];
    const seen = new Set();

    for (const message of messages) {
      const otherUserId =
        message.sender_id === req.user.id
          ? message.receiver_id
          : message.sender_id;

      const key = `${message.property_id}-${otherUserId}`;

      if (seen.has(key)) continue;
      seen.add(key);

      conversations.push({
        property: message.property,
        other_user:
          message.sender_id === req.user.id
            ? message.receiver
            : message.sender,
        last_message: message,
        unread_count: messages.filter(
          item =>
            item.property_id === message.property_id &&
            item.sender_id === otherUserId &&
            item.receiver_id === req.user.id &&
            !item.is_read
        ).length,
      });
    }

    res.json({ conversations });
  } catch (err) {
    next(err);
  }
}

// Unread message count
async function getUnreadCount(req, res, next) {
  try {
    const count = await prisma.message.count({
      where: {
        receiver_id: req.user.id,
        is_read: false,
      },
    });

    res.json({ unread_count: count });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  sendMessage,
  getConversation,
  getConversations,
  getUnreadCount,
};