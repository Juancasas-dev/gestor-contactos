-- CreateEnum
CREATE TYPE "ContactType" AS ENUM ('CLIENTE', 'PROVEEDOR');

-- CreateEnum
CREATE TYPE "PhoneType" AS ENUM ('CELULAR', 'FIJO');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "tokenHash" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateTable
CREATE TABLE "Contact" (
    "id" SERIAL NOT NULL,
    "type" "ContactType" NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "dni" VARCHAR(8) NOT NULL,
    "photoFile" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Phone" (
    "id" SERIAL NOT NULL,
    "number" VARCHAR(9) NOT NULL,
    "type" "PhoneType" NOT NULL,
    "contactId" INTEGER NOT NULL,

    CONSTRAINT "Phone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Email" (
    "id" SERIAL NOT NULL,
    "address" TEXT NOT NULL,
    "contactId" INTEGER NOT NULL,

    CONSTRAINT "Email_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_dni_key" ON "Contact"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Phone_contactId_number_key" ON "Phone"("contactId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Email_address_key" ON "Email"("address");

-- CreateIndex
CREATE INDEX "Email_contactId_idx" ON "Email"("contactId");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Phone" ADD CONSTRAINT "Phone_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Email" ADD CONSTRAINT "Email_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =====================================================================
-- Reglas escritas a mano (Prisma no las genera desde schema.prisma)
-- =====================================================================

-- Un CELULAR no puede repetirse entre contactos. Es un índice único PARCIAL:
-- solo incluye las filas de tipo CELULAR, así que los FIJO pueden compartirse.
CREATE UNIQUE INDEX "Phone_celular_unico" ON "Phone"("number") WHERE "type" = 'CELULAR';

-- El formato debe coincidir con el tipo. Sin esto, un celular guardado como
-- FIJO esquivaría el índice anterior.
ALTER TABLE "Phone" ADD CONSTRAINT "Phone_formato_valido" CHECK (
    ("type" = 'CELULAR' AND "number" ~ '^9[0-9]{8}$') OR
    ("type" = 'FIJO'    AND "number" ~ '^0[0-9]{8}$')
);

-- Los correos se guardan en minúsculas y sin espacios. Sin esto,
-- "Ana@x.com" y "ana@x.com" contarían como distintos para el índice único.
ALTER TABLE "Email" ADD CONSTRAINT "Email_normalizado" CHECK (
    "address" = lower("address") AND "address" !~ '\s'
);
