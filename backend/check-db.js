const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const migrations = await prisma.$queryRawUnsafe(
      'SELECT migration_name, finished_at, rolled_back_at FROM _prisma_migrations'
    );
    console.log('\n--- DATABASE MIGRATIONS ---');
    console.log(migrations);

    const columns = await prisma.$queryRawUnsafe(
      'SHOW COLUMNS FROM rental_agreements'
    );
    console.log('\n--- RENTAL AGREEMENT COLUMNS ---');
    console.log(columns);
  } catch (error) {
    console.log(error.message);
  } finally {
    await prisma.$disconnect();
  }
}

check();
