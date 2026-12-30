-- Knex collections. Administrator-created resorts are public by default.
-- Partner submissions explicitly set listed=false until an administrator approves them.
CREATE TABLE `resorts` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `slug` VARCHAR(120) NOT NULL UNIQUE,
    `name` VARCHAR(180) NOT NULL,
    `location` VARCHAR(180) NOT NULL,
    `stars` TINYINT NULL,
    `category` VARCHAR(80) NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(600) NULL,
    `website` VARCHAR(600) NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `listed` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `resorts_order_idx` (`sort_order`),
    INDEX `resorts_listed_idx` (`listed`, `id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- JSON strings are parsed by the partner handlers. Keep them as text for mysql2.
CREATE TABLE `partner_profiles` (
    `resort_id` INT NOT NULL PRIMARY KEY,
    `logo_url` VARCHAR(600) NULL,
    `tagline` VARCHAR(200) NULL,
    `address` VARCHAR(500) NULL,
    `city` VARCHAR(180) NULL,
    `state` VARCHAR(120) NULL,
    `pincode` VARCHAR(12) NULL,
    `lat` DECIMAL(10,7) NULL,
    `lng` DECIMAL(10,7) NULL,
    `contact_phone` VARCHAR(40) NULL,
    `contact_email` VARCHAR(255) NULL,
    `details` LONGTEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT `partner_profiles_resort_fk` FOREIGN KEY (`resort_id`) REFERENCES `resorts` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `partner_items` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `resort_id` INT NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `data` LONGTEXT NOT NULL,
    `status` VARCHAR(20) NOT NULL,
    `created_by` INT NULL,
    `reviewed_by` VARCHAR(255) NULL,
    `review_note` VARCHAR(1000) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `partner_items_resort_idx` (`resort_id`, `kind`, `status`),
    INDEX `partner_items_status_idx` (`status`, `kind`),
    CONSTRAINT `partner_items_resort_fk` FOREIGN KEY (`resort_id`) REFERENCES `resorts` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `partner_items_author_fk` FOREIGN KEY (`created_by`) REFERENCES `partner_users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `destinations` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `slug` VARCHAR(120) NOT NULL UNIQUE,
    `name` VARCHAR(160) NOT NULL,
    `region` VARCHAR(160) NOT NULL,
    `theme` VARCHAR(80) NOT NULL,
    `tagline` VARCHAR(255) NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(600) NULL,
    `rating` DECIMAL(4,2) NULL,
    `lat` DECIMAL(10,7) NULL,
    `lng` DECIMAL(10,7) NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `destinations_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `benefits` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `title` VARCHAR(160) NOT NULL,
    `description` TEXT NULL,
    `icon` VARCHAR(60) NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `benefits_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `plans` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(60) NOT NULL UNIQUE,
    `name` VARCHAR(160) NOT NULL,
    `subtitle` VARCHAR(255) NULL,
    `price` DECIMAL(14,2) NOT NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
    `gst_note` VARCHAR(120) NULL,
    `down_payment` DECIMAL(14,2) NULL,
    `balance` DECIMAL(14,2) NULL,
    `emi_quarterly` DECIMAL(14,2) NULL,
    `emi_monthly` DECIMAL(14,2) NULL,
    `seats_total` INT NULL,
    `seats_taken` INT NULL,
    `badge` VARCHAR(80) NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `plans_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `plan_features` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `plan_id` INT NOT NULL,
    `label` VARCHAR(160) NOT NULL,
    `value` VARCHAR(255) NULL,
    `included` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `plan_features_order_idx` (`sort_order`),
    INDEX `plan_features_plan_idx` (`plan_id`, `sort_order`),
    CONSTRAINT `plan_features_plan_fk` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `steps` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `step_no` INT NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `description` TEXT NULL,
    `icon` VARCHAR(60) NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `steps_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `faqs` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `question` VARCHAR(300) NOT NULL,
    `answer` MEDIUMTEXT NOT NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `faqs_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `stats` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `label` VARCHAR(160) NOT NULL,
    `value` DECIMAL(14,2) NOT NULL,
    `prefix` VARCHAR(20) NULL,
    `suffix` VARCHAR(20) NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `stats_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `testimonials` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(160) NOT NULL,
    `location` VARCHAR(160) NULL,
    `quote` MEDIUMTEXT NOT NULL,
    `rating` TINYINT NULL,
    `image_url` VARCHAR(600) NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `testimonials_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `themes` (
    `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `slug` VARCHAR(120) NOT NULL UNIQUE,
    `name` VARCHAR(160) NOT NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(600) NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX `themes_order_idx` (`sort_order`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- A null nightly rate inherits the room rate. Legacy bookings have not consumed inventory.
ALTER TABLE `partner_rooms` ADD COLUMN `image_url` VARCHAR(600) NULL;
ALTER TABLE `room_inventory` ADD COLUMN `rate` INT NULL;
ALTER TABLE `partner_bookings`
    ADD COLUMN `inventory_held` BOOLEAN NOT NULL DEFAULT false,
    ADD INDEX `partner_bookings_room_stay_idx` (`room_id`, `status`, `check_in`, `check_out`);
