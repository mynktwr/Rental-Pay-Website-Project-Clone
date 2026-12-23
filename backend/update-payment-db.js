const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updatePaymentDatabase() {
  try {
    // 1. Add community_name to donations
    await prisma.$executeRawUnsafe(`
      ALTER TABLE donations
      ADD COLUMN community_name VARCHAR(120) NULL
    `);

    console.log('SUCCESS: Donation community column added.');

    // 2. Create payments table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE payments (
        id INT NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        agreement_id INT NULL,
        payment_type ENUM(
          'RENT',
          'SECURITY_DEPOSIT',
          'VOLUNTARY_CONTRIBUTION'
        ) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        status ENUM(
          'PENDING',
          'SUCCESS',
          'FAILED'
        ) NOT NULL DEFAULT 'PENDING',
        payment_reference VARCHAR(120) NOT NULL,
        payment_method VARCHAR(40) NOT NULL DEFAULT 'DEMO',
        description VARCHAR(255) NULL,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

        PRIMARY KEY (id),
        UNIQUE KEY payments_payment_reference_key (payment_reference),
        INDEX payments_user_id_idx (user_id),
        INDEX payments_agreement_id_idx (agreement_id),
        INDEX payments_status_idx (status),

        CONSTRAINT payments_user_id_fkey
          FOREIGN KEY (user_id)
          REFERENCES users(id)
          ON DELETE CASCADE
          ON UPDATE CASCADE,

        CONSTRAINT payments_agreement_id_fkey
          FOREIGN KEY (agreement_id)
          REFERENCES rental_agreements(id)
          ON DELETE SET NULL
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    `);

    console.log('SUCCESS: Payments table created.');

    // 3. Verify changes
    console.log('\n--- PAYMENTS TABLE ---');
    console.log(
      await prisma.$queryRawUnsafe("SHOW COLUMNS FROM payments")
    );

    console.log('\n--- DONATIONS TABLE ---');
    console.log(
      await prisma.$queryRawUnsafe("SHOW COLUMNS FROM donations")
    );

  } catch (error) {
    console.log('DATABASE UPDATE ERROR:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

updatePaymentDatabase();
