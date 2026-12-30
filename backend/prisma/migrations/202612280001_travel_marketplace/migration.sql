-- CreateTable
CREATE TABLE `TravelAgent` (
    `id` VARCHAR(36) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `region` VARCHAR(100) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `specialty` VARCHAR(180) NOT NULL,
    `languages` JSON NOT NULL,
    `services` JSON NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    `reviewNote` VARCHAR(500) NULL,
    `sessionVersion` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `TravelAgent_email_key`(`email`),
    INDEX `TravelAgent_status_region_idx`(`status`, `region`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TravelOffer` (
    `id` VARCHAR(36) NOT NULL,
    `agentId` VARCHAR(36) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `region` VARCHAR(100) NOT NULL,
    `cities` JSON NOT NULL,
    `hotelName` VARCHAR(180) NOT NULL,
    `nights` INTEGER NOT NULL,
    `pricePaise` INTEGER NOT NULL,
    `theme` VARCHAR(100) NOT NULL,
    `meal` VARCHAR(180) NOT NULL,
    `transfer` VARCHAR(180) NOT NULL,
    `sightseeing` JSON NOT NULL,
    `facilities` JSON NOT NULL,
    `itinerary` JSON NOT NULL,
    `exclusions` JSON NOT NULL,
    `validFrom` DATE NOT NULL,
    `validTo` DATE NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    `reviewNote` VARCHAR(500) NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TravelOffer_agentId_status_idx`(`agentId`, `status`),
    INDEX `TravelOffer_status_region_validTo_idx`(`status`, `region`, `validTo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TravelQuote` (
    `id` VARCHAR(36) NOT NULL,
    `memberId` VARCHAR(36) NOT NULL,
    `agentId` VARCHAR(36) NOT NULL,
    `offerId` VARCHAR(36) NOT NULL,
    `requestKey` VARCHAR(36) NOT NULL,
    `offerTitle` VARCHAR(180) NOT NULL,
    `agentName` VARCHAR(120) NOT NULL,
    `requestedDate` DATE NOT NULL,
    `guests` INTEGER NOT NULL,
    `rooms` INTEGER NOT NULL,
    `baseEstimatePaise` INTEGER NOT NULL,
    `note` VARCHAR(500) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'REQUESTED',
    `quoteAmountPaise` INTEGER NULL,
    `quoteNote` VARCHAR(1000) NULL,
    `quoteValidTo` DATE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TravelQuote_memberId_createdAt_idx`(`memberId`, `createdAt`),
    INDEX `TravelQuote_agentId_status_idx`(`agentId`, `status`),
    UNIQUE INDEX `TravelQuote_memberId_requestKey_key`(`memberId`, `requestKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TravelAudit` (
    `id` VARCHAR(36) NOT NULL,
    `actorType` VARCHAR(20) NOT NULL,
    `actorId` VARCHAR(36) NOT NULL,
    `action` VARCHAR(60) NOT NULL,
    `resourceId` VARCHAR(36) NOT NULL,
    `fromStatus` VARCHAR(20) NULL,
    `toStatus` VARCHAR(20) NULL,
    `reason` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `TravelAudit_resourceId_createdAt_idx`(`resourceId`, `createdAt`),
    INDEX `TravelAudit_actorType_actorId_createdAt_idx`(`actorType`, `actorId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TravelOffer` ADD CONSTRAINT `TravelOffer_agentId_fkey` FOREIGN KEY (`agentId`) REFERENCES `TravelAgent`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TravelQuote` ADD CONSTRAINT `TravelQuote_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `CommunityUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TravelQuote` ADD CONSTRAINT `TravelQuote_agentId_fkey` FOREIGN KEY (`agentId`) REFERENCES `TravelAgent`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TravelQuote` ADD CONSTRAINT `TravelQuote_offerId_fkey` FOREIGN KEY (`offerId`) REFERENCES `TravelOffer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

