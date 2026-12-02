CREATE TABLE `UserPreference` (
 `id` VARCHAR(191) NOT NULL,
 `userId` VARCHAR(191) NOT NULL,
 `cart` TEXT NOT NULL,
 `favorites` TEXT NOT NULL,
 `updatedAt` VARCHAR(191) NOT NULL,
 UNIQUE INDEX `UserPreference_userId_key` (`userId`),
 PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `UserPreference` ADD CONSTRAINT `UserPreference_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
