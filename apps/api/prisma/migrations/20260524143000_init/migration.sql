-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'TECHNICIAN', 'MERCHANT_ADMIN', 'CITY_OPERATOR', 'PLATFORM_ADMIN');

-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('DRAFT', 'PENDING_PAYMENT', 'PAID', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'IN_SERVICE', 'COMPLETED', 'CANCELED', 'REFUNDING', 'REFUNDED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "ChargeModel" AS ENUM ('PLATFORM_COMMISSION', 'MERCHANT_SAAS');

-- CreateEnum
CREATE TYPE "SettlementParty" AS ENUM ('PROVIDER', 'CITY_OPERATOR', 'PLATFORM', 'RISK_RESERVE');

-- CreateTable
CREATE TABLE "ServiceItem" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "chargeModel" "ChargeModel" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Merchant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "auditStatus" "AuditStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Merchant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Technician" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "auditStatus" "AuditStatus" NOT NULL DEFAULT 'PENDING',
    "merchantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Technician_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingOrder" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "scheduledStart" TIMESTAMP(3) NOT NULL,
    "address" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "chargeModel" "ChargeModel" NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "technicianId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SettlementLedger" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SettlementLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SettlementEntry" (
    "id" TEXT NOT NULL,
    "ledgerId" TEXT NOT NULL,
    "party" "SettlementParty" NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SettlementEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "reporterRole" "Role" NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServiceItem_city_active_idx" ON "ServiceItem"("city", "active");

-- CreateIndex
CREATE INDEX "Technician_auditStatus_idx" ON "Technician"("auditStatus");

-- CreateIndex
CREATE INDEX "Technician_merchantId_idx" ON "Technician"("merchantId");

-- CreateIndex
CREATE INDEX "BookingOrder_customerId_idx" ON "BookingOrder"("customerId");

-- CreateIndex
CREATE INDEX "BookingOrder_serviceId_idx" ON "BookingOrder"("serviceId");

-- CreateIndex
CREATE INDEX "BookingOrder_status_idx" ON "BookingOrder"("status");

-- CreateIndex
CREATE INDEX "BookingOrder_technicianId_idx" ON "BookingOrder"("technicianId");

-- CreateIndex
CREATE INDEX "SettlementLedger_transactionId_idx" ON "SettlementLedger"("transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "SettlementLedger_orderId_transactionId_key" ON "SettlementLedger"("orderId", "transactionId");

-- CreateIndex
CREATE INDEX "SettlementEntry_ledgerId_idx" ON "SettlementEntry"("ledgerId");

-- CreateIndex
CREATE INDEX "SafetyEvent_orderId_idx" ON "SafetyEvent"("orderId");

-- CreateIndex
CREATE INDEX "SafetyEvent_reporterRole_reporterId_idx" ON "SafetyEvent"("reporterRole", "reporterId");

-- AddForeignKey
ALTER TABLE "Technician" ADD CONSTRAINT "Technician_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingOrder" ADD CONSTRAINT "BookingOrder_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingOrder" ADD CONSTRAINT "BookingOrder_technicianId_fkey" FOREIGN KEY ("technicianId") REFERENCES "Technician"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementLedger" ADD CONSTRAINT "SettlementLedger_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "BookingOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementEntry" ADD CONSTRAINT "SettlementEntry_ledgerId_fkey" FOREIGN KEY ("ledgerId") REFERENCES "SettlementLedger"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyEvent" ADD CONSTRAINT "SafetyEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "BookingOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
