-- Vincula el contacto comercial a una identidad estable, sin fusionar por correo.
ALTER TABLE `Customer` ADD COLUMN `userId` VARCHAR(191) NULL,
 ADD COLUMN `address` VARCHAR(500) NOT NULL DEFAULT '';
CREATE UNIQUE INDEX `Customer_userId_key` ON `Customer`(`userId`);
ALTER TABLE `Customer` ADD CONSTRAINT `Customer_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Recupera cuentas ya registradas. Los datos ausentes se conservan vacíos.
INSERT INTO `Customer` (`id`, `userId`, `name`, `document`, `phone`, `address`, `email`, `active`)
SELECT UUID(), u.id, u.name, '',
 COALESCE((SELECT o.phone FROM `Order` o WHERE o.userId = u.id ORDER BY o.createdAt DESC, o.id DESC LIMIT 1), ''),
 COALESCE((SELECT o.address FROM `Order` o WHERE o.userId = u.id ORDER BY o.createdAt DESC, o.id DESC LIMIT 1), ''),
 u.email, u.active
FROM `User` u LEFT JOIN `Customer` c ON c.userId = u.id
WHERE u.role = 'CUSTOMER' AND c.id IS NULL;

-- Completa ventas históricas de pedidos autenticados sin reasignar contactos explícitos.
UPDATE `Sale` s JOIN `Order` o ON o.id = s.orderId JOIN `Customer` c ON c.userId = o.userId
SET s.customerId = c.id WHERE s.customerId IS NULL;
