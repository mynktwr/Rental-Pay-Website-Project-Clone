const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDatabase() {
  try {
    console.log('\n--- PAYMENTS TABLE ---');
    console.log(await prisma.$queryRawUnsafe("SHOW TABLES LIKE 'payments'"));

    console.log('\n--- DONATIONS COLUMNS ---');
    console.log(await prisma.$queryRawUnsafe("SHOW COLUMNS FROM donations"));

    console.log('\n--- RENTAL AGREEMENTS COLUMNS ---');
    console.log(await prisma.$queryRawUnsafe("SHOW COLUMNS FROM rental_agreements"));

  } catch (error) {
    console.log('DATABASE CHECK ERROR:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabase();
