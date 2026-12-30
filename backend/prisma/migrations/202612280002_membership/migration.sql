-- Existing community accounts may still use OTP only.
ALTER TABLE `CommunityUser` ADD COLUMN `passwordHash` VARCHAR(255) NULL;

CREATE TABLE `MembershipApplication` (
    `id` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `fullName` VARCHAR(100) NOT NULL,
    `phone` VARCHAR(30) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `plan` VARCHAR(60) NOT NULL,
    `listAmount` INTEGER NULL,
    `discountPercent` INTEGER NOT NULL DEFAULT 0,
    `discountNote` VARCHAR(200) NULL,
    `years` INTEGER NOT NULL DEFAULT 5,
    `country` VARCHAR(60) NULL,
    `familyMembers` INTEGER NULL,
    `destinations` VARCHAR(500) NULL,
    `travelFrequency` VARCHAR(60) NULL,
    `requirements` VARCHAR(1000) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    `memberCode` VARCHAR(24) NULL,
    `paymentLink` VARCHAR(500) NULL,
    `adminNote` VARCHAR(500) NULL,
    `decidedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MembershipApplication_userId_key`(`userId`),
    UNIQUE INDEX `MembershipApplication_memberCode_key`(`memberCode`),
    INDEX `MembershipApplication_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `MembershipCoupon` (
    `id` VARCHAR(36) NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `percent` INTEGER NOT NULL,
    `note` VARCHAR(200) NULL,
    `expiresAt` DATETIME(3) NULL,
    `maxUses` INTEGER NULL,
    `usedCount` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MembershipCoupon_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `MembershipApplication` ADD CONSTRAINT `MembershipApplication_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `CommunityUser`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
