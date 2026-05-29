-- File Path: rpms/database/schema.sql

-- Drop database if exists and recreate for clean setup
CREATE DATABASE IF NOT EXISTS rpms_db;
USE rpms_db;

-- Drop tables in reverse order of foreign keys to avoid referential integrity conflicts
DROP TABLE IF EXISTS MaintenanceRequests;
DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Tenants;
DROP TABLE IF EXISTS Properties;
DROP TABLE IF EXISTS Users;

-- Drop trigger, procedure, and view if they exist
DROP TRIGGER IF EXISTS before_payment_insert;
DROP PROCEDURE IF EXISTS RecordRentPayment;
DROP VIEW IF EXISTS TenantPaymentSummary;

-- 1. Users Table
CREATE TABLE Users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('owner', 'tenant') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Properties Table
CREATE TABLE Properties (
    property_id INT PRIMARY KEY AUTO_INCREMENT,
    owner_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    rent_amount DECIMAL(10,2) NOT NULL,
    num_rooms INT NOT NULL,
    description TEXT,
    CONSTRAINT fk_property_owner FOREIGN KEY (owner_id) 
        REFERENCES Users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Tenants Table
CREATE TABLE Tenants (
    tenant_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    property_id INT NOT NULL,
    phone VARCHAR(20) NOT NULL,
    lease_start DATE NOT NULL,
    lease_end DATE NOT NULL,
    CONSTRAINT fk_tenant_user FOREIGN KEY (user_id) 
        REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_tenant_property FOREIGN KEY (property_id) 
        REFERENCES Properties(property_id) ON DELETE CASCADE,
    CONSTRAINT unique_tenant_user UNIQUE (user_id) -- One user can only be a tenant in one property at a time
) ENGINE=InnoDB;

-- 4. Payments Table
CREATE TABLE Payments (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    tenant_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    status ENUM('Paid', 'Pending') DEFAULT 'Pending',
    CONSTRAINT fk_payment_tenant FOREIGN KEY (tenant_id) 
        REFERENCES Tenants(tenant_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. MaintenanceRequests Table
CREATE TABLE MaintenanceRequests (
    request_id INT PRIMARY KEY AUTO_INCREMENT,
    tenant_id INT NOT NULL,
    property_id INT NOT NULL,
    description TEXT NOT NULL,
    status ENUM('Pending', 'In Progress', 'Resolved') DEFAULT 'Pending',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_maintenance_tenant FOREIGN KEY (tenant_id) 
        REFERENCES Tenants(tenant_id) ON DELETE CASCADE,
    CONSTRAINT fk_maintenance_property FOREIGN KEY (property_id) 
        REFERENCES Properties(property_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- DBMS ADVANCED FEATURES (Triggers, Stored Procedures, Views)
-- -------------------------------------------------------------

-- A. Payment Validation Trigger
-- Ensures that payment amounts must be strictly positive before being inserted
DELIMITER //
CREATE TRIGGER before_payment_insert
BEFORE INSERT ON Payments
FOR EACH ROW
BEGIN
    IF NEW.amount <= 0.00 THEN
        SIGNAL SQLSTATE '45000' 
        SET MESSAGE_TEXT = 'Payment integrity violation: Amount must be greater than zero.';
    END IF;
END //
DELIMITER ;

-- B. Rent Record Stored Procedure
-- Encapsulates checking tenant validity and inserting a new payment safely
DELIMITER //
CREATE PROCEDURE RecordRentPayment(
    IN p_tenant_id INT,
    IN p_amount DECIMAL(10,2),
    IN p_payment_date DATE,
    IN p_status ENUM('Paid', 'Pending')
)
BEGIN
    -- Validate whether the tenant exists
    IF NOT EXISTS (SELECT 1 FROM Tenants WHERE tenant_id = p_tenant_id) THEN
        SIGNAL SQLSTATE '45000' 
        SET MESSAGE_TEXT = 'Foreign key constraint failure: Tenant ID does not exist.';
    ELSE
        -- Insert payment record
        INSERT INTO Payments (tenant_id, amount, payment_date, status)
        VALUES (p_tenant_id, p_amount, p_payment_date, p_status);
    END IF;
END //
DELIMITER ;

-- C. Tenant Payment Summary View
-- Computes the total paid and total pending rent amounts grouped by tenant and property
CREATE VIEW TenantPaymentSummary AS
SELECT 
    t.tenant_id,
    u.name AS tenant_name,
    p.title AS property_title,
    p.rent_amount AS monthly_rent,
    COALESCE(SUM(CASE WHEN pay.status = 'Paid' THEN pay.amount ELSE 0 END), 0) AS total_paid,
    COALESCE(SUM(CASE WHEN pay.status = 'Pending' THEN pay.amount ELSE 0 END), 0) AS total_pending,
    t.lease_start,
    t.lease_end
FROM Tenants t
JOIN Users u ON t.user_id = u.user_id
JOIN Properties p ON t.property_id = p.property_id
LEFT JOIN Payments pay ON t.tenant_id = pay.tenant_id
GROUP BY t.tenant_id, u.name, p.title, p.rent_amount, t.lease_start, t.lease_end;
