const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateDatabase() {
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE rental_agreements
      ADD COLUMN owner_signature TEXT NULL,
      ADD COLUMN tenant_signature TEXT NULL,
      ADD COLUMN owner_signed_at DATETIME(3) NULL,
      ADD COLUMN tenant_signed_at DATETIME(3) NULL,
      ADD COLUMN purpose VARCHAR(191) NULL DEFAULT 'Residential',
      ADD COLUMN rent_due_day INTEGER NOT NULL DEFAULT 5,
      ADD COLUMN notice_period_days INTEGER NOT NULL DEFAULT 30,
      ADD COLUMN maintenance_terms TEXT NULL,
      ADD COLUMN utilities_terms TEXT NULL,
      ADD COLUMN occupants TEXT NULL,
      ADD COLUMN owner_address TEXT NULL,
      ADD COLUMN tenant_address TEXT NULL,
      ADD COLUMN execution_city VARCHAR(191) NULL DEFAULT 'Bhopal',
      ADD COLUMN witness1_name VARCHAR(191) NULL,
      ADD COLUMN witness1_address TEXT NULL,
      ADD COLUMN witness2_name VARCHAR(191) NULL,
      ADD COLUMN witness2_address TEXT NULL
    `);

    console.log('SUCCESS: Agreement columns added.');

    const columns = await prisma.$queryRawUnsafe(
      'SHOW COLUMNS FROM rental_agreements'
    );

    console.log(columns);
  } catch (error) {
    console.log('DATABASE UPDATE ERROR:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

updateDatabase();
