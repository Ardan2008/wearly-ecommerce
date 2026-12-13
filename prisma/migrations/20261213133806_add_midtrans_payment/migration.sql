/*
  Warnings:

  - A unique constraint covering the columns `[gateway_order_id]` on the table `payments` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[gateway_transaction_id]` on the table `payments` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `payments` ADD COLUMN `expires_at` DATETIME(3) NULL,
    ADD COLUMN `gateway` VARCHAR(30) NULL,
    ADD COLUMN `gateway_order_id` VARCHAR(50) NULL,
    ADD COLUMN `gateway_payment_type` VARCHAR(50) NULL,
    ADD COLUMN `gateway_transaction_id` VARCHAR(100) NULL,
    ADD COLUMN `gateway_transaction_status` VARCHAR(50) NULL,
    ADD COLUMN `payment_token` VARCHAR(255) NULL,
    ADD COLUMN `payment_url` VARCHAR(1000) NULL,
    MODIFY `status` ENUM('UNPAID', 'PENDING', 'PENDING_VERIFICATION', 'PAID', 'REJECTED', 'FAILED', 'EXPIRED', 'REFUNDED') NOT NULL DEFAULT 'UNPAID';

-- CreateTable
CREATE TABLE `store_bank_accounts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_name` VARCHAR(100) NOT NULL,
    `account_name` VARCHAR(100) NOT NULL,
    `account_number` VARCHAR(50) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `store_bank_accounts_is_active_idx`(`is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `payments_gateway_order_id_key` ON `payments`(`gateway_order_id`);

-- CreateIndex
CREATE UNIQUE INDEX `payments_gateway_transaction_id_key` ON `payments`(`gateway_transaction_id`);
