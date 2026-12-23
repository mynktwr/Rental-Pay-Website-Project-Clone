const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateInstitutionDatabase() {
  try {
    console.log('Starting Institution Database Update...');

    // 1. Create Institutions Table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS institutions (
        id INT NOT NULL AUTO_INCREMENT,
        institution_name VARCHAR(180) NOT NULL,
        category VARCHAR(120) NOT NULL,
        registration_number VARCHAR(120) NULL,
        address TEXT NOT NULL,
        purpose TEXT NOT NULL,
        contact_person VARCHAR(120) NOT NULL,
        email VARCHAR(160) NOT NULL,
        phone VARCHAR(30) NOT NULL,
        website VARCHAR(255) NULL,
        document_url VARCHAR(500) NULL,
        status ENUM('PENDING', 'APPROVED', 'REJECTED')
          NOT NULL DEFAULT 'PENDING',
        admin_note TEXT NULL,
        verified_at DATETIME(3) NULL,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        submitted_by_user_id INT NULL,

        PRIMARY KEY (id),
        UNIQUE KEY institutions_registration_number_key (registration_number),
        KEY institutions_status_idx (status),
        KEY institutions_category_idx (category),
        KEY institutions_submitter_idx (submitted_by_user_id),

        CONSTRAINT institutions_submitter_fkey
          FOREIGN KEY (submitted_by_user_id)
          REFERENCES users(id)
          ON DELETE SET NULL
          ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log('Institutions table checked/created.');

    // 2. Check Donation institution_id column
    const columns = await prisma.$queryRawUnsafe(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'donations'
        AND COLUMN_NAME = 'institution_id'
    `);

    if (columns.length === 0) {
      await prisma.$executeRawUnsafe(`
        ALTER TABLE donations
        ADD COLUMN institution_id INT NULL
      `);
      console.log('institution_id column added.');
    } else {
      console.log('institution_id column already exists.');
    }

    // 3. Check Donation institution index
    const indexes = await prisma.$queryRawUnsafe(`
      SELECT INDEX_NAME
      FROM INFORMATION_SCHEMA.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'donations'
        AND INDEX_NAME = 'donations_institution_id_idx'
    `);

    if (indexes.length === 0) {
      await prisma.$executeRawUnsafe(`
        CREATE INDEX donations_institution_id_idx
        ON donations(institution_id)
      `);
      console.log('Donation institution index added.');
    }

    // 4. Check Donation institution foreign key
    const foreignKeys = await prisma.$queryRawUnsafe(`
      SELECT CONSTRAINT_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'donations'
        AND CONSTRAINT_NAME = 'donations_institution_id_fkey'
    `);

    if (foreignKeys.length === 0) {
      await prisma.$executeRawUnsafe(`
        ALTER TABLE donations
        ADD CONSTRAINT donations_institution_id_fkey
        FOREIGN KEY (institution_id)
        REFERENCES institutions(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
      `);
      console.log('Donation institution foreign key added.');
    } else {
      console.log('Donation institution foreign key already exists.');
    }

    console.log('Institution Database Update Completed Successfully.');

  } catch (error) {
    console.error('Institution Database Update Failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

updateInstitutionDatabase();