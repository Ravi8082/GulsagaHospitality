-- Formerly provisioned on first request. Preserve tables already created by Knex.
CREATE TABLE IF NOT EXISTS `member_backs` (
    `id` int unsigned not null auto_increment primary key,
    `user_id` varchar(36) not null,
    `kind` varchar(12) not null,
    `amount` decimal(12, 2) not null,
    `note` varchar(255) null,
    `created_by` varchar(120) null,
    `created_at` timestamp default CURRENT_TIMESTAMP,
    index `member_backs_user_id_index`(`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `legal_policies` (
    `slug` varchar(40),
    `title` varchar(160) not null,
    `body` longtext null,
    `pdf_id` varchar(36) null,
    `pdf_name` varchar(200) null,
    `version` int not null default '1',
    `updated_by` varchar(120) null,
    `updated_at` timestamp default CURRENT_TIMESTAMP, primary key (`slug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `policy_acceptances` (
    `id` int unsigned not null auto_increment primary key,
    `context` varchar(20) not null,
    `name` varchar(120) null,
    `email` varchar(255) not null,
    `phone` varchar(30) null,
    `reference` varchar(80) null,
    `policies` varchar(255) not null,
    `ip` varchar(64) null,
    `user_agent` varchar(255) null,
    `created_at` timestamp default CURRENT_TIMESTAMP,
    index `policy_acceptances_context_index`(`context`),
    index `policy_acceptances_email_index`(`email`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `whatsapp_contacts` (
    `phone` varchar(20),
    `name` varchar(120) null,
    `opted_in` boolean not null default '1',
    `created_at` timestamp default CURRENT_TIMESTAMP,
    `updated_at` timestamp default CURRENT_TIMESTAMP, primary key (`phone`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `whatsapp_partner_numbers` (
    `id` int unsigned not null auto_increment primary key,
    `resort_id` int not null,
    `phone` varchar(20) not null,
    `name` varchar(120) null,
    index `whatsapp_partner_numbers_resort_id_index`(`resort_id`),
    unique `whatsapp_partner_numbers_resort_id_phone_unique`(`resort_id`, `phone`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `whatsapp_sessions` (
    `phone` varchar(30),
    `flow` varchar(20) not null,
    `step` varchar(20) not null,
    `data` text null,
    `updated_at` timestamp default CURRENT_TIMESTAMP, primary key (`phone`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `whatsapp_payments` (
    `id` int unsigned not null auto_increment primary key,
    `booking_id` int not null,
    `link_id` varchar(60) null,
    `short_url` varchar(255) null,
    `amount` int not null,
    `status` varchar(20) not null default 'created',
    `created_at` timestamp default CURRENT_TIMESTAMP,
    `paid_at` timestamp null,
    index `whatsapp_payments_booking_id_index`(`booking_id`),
    unique `whatsapp_payments_link_id_unique`(`link_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `whatsapp_messages` (
    `id` int unsigned not null auto_increment primary key,
    `phone` varchar(20) not null,
    `direction` varchar(10) not null,
    `kind` varchar(12) not null,
    `body` text null,
    `external_id` varchar(120) null,
    `status` varchar(20) not null default 'ok',
    `created_at` timestamp default CURRENT_TIMESTAMP,
    index `whatsapp_messages_phone_index`(`phone`),
    unique `whatsapp_messages_external_id_unique`(`external_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
