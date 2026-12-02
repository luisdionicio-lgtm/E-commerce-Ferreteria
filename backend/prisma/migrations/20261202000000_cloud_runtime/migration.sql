CREATE TABLE `TransactionLock` (
 `id` VARCHAR(191) NOT NULL,
 `version` INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
INSERT INTO `TransactionLock` (`id`, `version`) VALUES ('store', 0);
CREATE TABLE `RateLimit` (
 `id` VARCHAR(191) NOT NULL,
 `hits` INTEGER NOT NULL,
 `resetAt` VARCHAR(191) NOT NULL,
 PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
