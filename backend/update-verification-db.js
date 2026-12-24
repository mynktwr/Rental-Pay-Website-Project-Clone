const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateVerificationDatabase() {
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE users
      ADD COLUMN verification_status
      ENUM('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED')
      NOT NULL DEFAULT 'NOT_SUBMITTED'
    `);

    await prisma.$executeRawUnsafe(`
      ALTER TABLE users
      ADD COLUMN verification_document_url VARCHAR(500) NULL
    `);

    await prisma.$executeRawUnsafe(`
      ALTER TABLE users
      ADD COLUMN verification_note TEXT NULL
    `);

    await prisma.$executeRawUnsafe(`
      ALTER TABLE users
      ADD COLUMN verified_at DATETIME NULL
    `);

    console.log('Verification database columns added successfully.');
  } catch (error) {
    console.error('Database update failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

updateVerificationDatabase();