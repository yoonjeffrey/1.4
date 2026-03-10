CREATE DATABASE IF NOT EXISTS libro_db;

USE libro_db;

CREATE TABLE IF NOT EXISTS articles (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    area VARCHAR(255) NOT NULL,
    status ENUM('enviado', 'asignado', 'en-revision', 'revisado', 'decision') NOT NULL DEFAULT 'enviado',
    reviewer VARCHAR(255),
    submittedDate DATE,
    assignedDate DATE,
    dueDate DATE,
    completedDate DATE,
    updatedAt BIGINT NOT NULL,
    deleted TINYINT(1) DEFAULT 0
);
