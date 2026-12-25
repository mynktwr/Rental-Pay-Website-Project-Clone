-- AlterTable
ALTER TABLE `donations` ADD COLUMN `community_name` VARCHAR(120) NULL,
    ADD COLUMN `institution_id` INTEGER NULL;

-- AlterTable
ALTER TABLE `properties` ADD COLUMN `latitude` DOUBLE NULL,
    ADD COLUMN `longitude` DOUBLE NULL,
    MODIFY `city` VARCHAR(100) NOT NULL DEFAULT 'Indore';

-- AlterTable
ALTER TABLE `users` ADD COLUMN `verification_document_url` VARCHAR(500) NULL,
    ADD COLUMN `verification_note` TEXT NULL,
    ADD COLUMN `verification_status` ENUM('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'NOT_SUBMITTED',
    ADD COLUMN `verified_at` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `institutions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `institution_name` VARCHAR(180) NOT NULL,
    `category` VARCHAR(120) NOT NULL,
    `registration_number` VARCHAR(120) NULL,
    `address` TEXT NOT NULL,
    `purpose` TEXT NOT NULL,
    `contact_person` VARCHAR(120) NOT NULL,
    `email` VARCHAR(160) NOT NULL,
    `phone` VARCHAR(30) NOT NULL,
    `website` VARCHAR(255) NULL,
    `document_url` VARCHAR(500) NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `admin_note` TEXT NULL,
    `verified_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `submitted_by_user_id` INTEGER NULL,

    UNIQUE INDEX `institutions_registration_number_key`(`registration_number`),
    INDEX `institutions_status_idx`(`status`),
    INDEX `institutions_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rental_agreements` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `property_id` INTEGER NOT NULL,
    `owner_id` INTEGER NOT NULL,
    `tenant_id` INTEGER NOT NULL,
    `monthly_rent` DECIMAL(10, 2) NOT NULL,
    `security_deposit` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `terms` TEXT NULL,
    `owner_signature` TEXT NULL,
    `tenant_signature` TEXT NULL,
    `owner_signed_at` DATETIME(3) NULL,
    `tenant_signed_at` DATETIME(3) NULL,
    `purpose` VARCHAR(191) NULL DEFAULT 'Residential',
    `rent_due_day` INTEGER NOT NULL DEFAULT 5,
    `notice_period_days` INTEGER NOT NULL DEFAULT 30,
    `maintenance_terms` TEXT NULL,
    `utilities_terms` TEXT NULL,
    `occupants` TEXT NULL,
    `owner_address` TEXT NULL,
    `tenant_address` TEXT NULL,
    `execution_city` VARCHAR(191) NULL DEFAULT 'Bhopal',
    `witness1_name` VARCHAR(191) NULL,
    `witness1_address` TEXT NULL,
    `witness2_name` VARCHAR(191) NULL,
    `witness2_address` TEXT NULL,
    `status` ENUM('PENDING', 'ACTIVE', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `rental_agreements_property_id_idx`(`property_id`),
    INDEX `rental_agreements_owner_id_idx`(`owner_id`),
    INDEX `rental_agreements_tenant_id_idx`(`tenant_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `agreement_id` INTEGER NULL,
    `payment_type` ENUM('RENT', 'SECURITY_DEPOSIT', 'VOLUNTARY_CONTRIBUTION') NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('PENDING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `payment_reference` VARCHAR(120) NOT NULL,
    `payment_method` VARCHAR(40) NOT NULL DEFAULT 'DEMO',
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `payments_payment_reference_key`(`payment_reference`),
    INDEX `payments_user_id_idx`(`user_id`),
    INDEX `payments_agreement_id_idx`(`agreement_id`),
    INDEX `payments_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `support_tickets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ticket_number` VARCHAR(30) NOT NULL,
    `user_id` INTEGER NOT NULL,
    `assigned_to` INTEGER NULL,
    `subject` VARCHAR(180) NOT NULL,
    `category` ENUM('RENTAL_ISSUE', 'PAYMENT_ISSUE', 'PROPERTY_ISSUE', 'ACCOUNT_ISSUE', 'TECHNICAL_ISSUE', 'OTHER') NOT NULL DEFAULT 'OTHER',
    `description` TEXT NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `admin_reply` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `resolved_at` DATETIME(3) NULL,

    UNIQUE INDEX `support_tickets_ticket_number_key`(`ticket_number`),
    INDEX `support_tickets_user_id_idx`(`user_id`),
    INDEX `support_tickets_status_idx`(`status`),
    INDEX `support_tickets_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `support_replies` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ticket_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `message` TEXT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `support_replies_ticket_id_idx`(`ticket_id`),
    INDEX `support_replies_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `messages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sender_id` INTEGER NOT NULL,
    `receiver_id` INTEGER NOT NULL,
    `property_id` INTEGER NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `messages_sender_id_receiver_id_property_id_idx`(`sender_id`, `receiver_id`, `property_id`),
    INDEX `messages_receiver_id_is_read_idx`(`receiver_id`, `is_read`),
    INDEX `messages_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `donations_institution_id_idx` ON `donations`(`institution_id`);

-- AddForeignKey
ALTER TABLE `donations` ADD CONSTRAINT `donations_institution_id_fkey` FOREIGN KEY (`institution_id`) REFERENCES `institutions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `institutions` ADD CONSTRAINT `institutions_submitted_by_user_id_fkey` FOREIGN KEY (`submitted_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rental_agreements` ADD CONSTRAINT `rental_agreements_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rental_agreements` ADD CONSTRAINT `rental_agreements_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rental_agreements` ADD CONSTRAINT `rental_agreements_tenant_id_fkey` FOREIGN KEY (`tenant_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_agreement_id_fkey` FOREIGN KEY (`agreement_id`) REFERENCES `rental_agreements`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_assigned_to_fkey` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `support_replies` ADD CONSTRAINT `support_replies_ticket_id_fkey` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `support_replies` ADD CONSTRAINT `support_replies_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_sender_id_fkey` FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_receiver_id_fkey` FOREIGN KEY (`receiver_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
