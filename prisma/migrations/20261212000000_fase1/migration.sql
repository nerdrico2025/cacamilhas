-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TripType" AS ENUM ('ONE_WAY', 'ROUND_TRIP');

-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('OUTBOUND', 'INBOUND');

-- CreateEnum
CREATE TYPE "Provider" AS ENUM ('SMILES', 'GOL');

-- CreateEnum
CREATE TYPE "SearchStatus" AS ENUM ('OK', 'BLOCKED', 'ERROR');

-- CreateEnum
CREATE TYPE "AlertChannel" AS ENUM ('TELEGRAM', 'EMAIL');

-- CreateTable
CREATE TABLE "settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "smilesMileCostBrl" DECIMAL(10,2) NOT NULL DEFAULT 15,
    "estimatedTaxBrl" DECIMAL(10,2) NOT NULL DEFAULT 45,
    "telegramChatId" TEXT,
    "alertCooldownHours" INTEGER NOT NULL DEFAULT 24,
    "collectorPaused" BOOLEAN NOT NULL DEFAULT false,
    "collectorPausedAt" TIMESTAMP(3),
    "collectorPauseReason" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routes" (
    "id" TEXT NOT NULL,
    "origin" VARCHAR(3) NOT NULL,
    "destination" VARCHAR(3) NOT NULL,
    "tripType" "TripType" NOT NULL DEFAULT 'ONE_WAY',
    "dateStart" DATE NOT NULL,
    "dateEnd" DATE NOT NULL,
    "minDays" INTEGER,
    "maxDays" INTEGER,
    "outboundWeekdays" INTEGER[],
    "returnWeekdays" INTEGER[],
    "directOnly" BOOLEAN NOT NULL DEFAULT false,
    "maxStops" INTEGER,
    "adults" INTEGER NOT NULL DEFAULT 1,
    "targetPriceBrl" DECIMAL(10,2),
    "targetMiles" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "checkIntervalHours" INTEGER NOT NULL DEFAULT 6,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_snapshots" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "direction" "Direction" NOT NULL,
    "provider" "Provider" NOT NULL,
    "origin" VARCHAR(3) NOT NULL,
    "destination" VARCHAR(3) NOT NULL,
    "departureDate" DATE NOT NULL,
    "departureAt" TIMESTAMP(3),
    "flightNumber" TEXT,
    "priceMiles" INTEGER,
    "priceCashBrl" DECIMAL(10,2),
    "taxBrl" DECIMAL(10,2),
    "equivalentBrl" DECIMAL(10,2),
    "stops" INTEGER NOT NULL,
    "durationMinutes" INTEGER,
    "deepLink" TEXT NOT NULL,
    "scrapedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_logs" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "provider" "Provider" NOT NULL,
    "origin" VARCHAR(3) NOT NULL,
    "destination" VARCHAR(3) NOT NULL,
    "departureDate" DATE NOT NULL,
    "status" "SearchStatus" NOT NULL,
    "httpStatus" INTEGER,
    "message" TEXT,
    "flightsFound" INTEGER NOT NULL DEFAULT 0,
    "durationMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerts_sent" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "fingerprintHash" TEXT NOT NULL,
    "sentPriceBrl" DECIMAL(10,2) NOT NULL,
    "channel" "AlertChannel" NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alerts_sent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "price_snapshots_routeId_runId_idx" ON "price_snapshots"("routeId", "runId");

-- CreateIndex
CREATE INDEX "price_snapshots_routeId_scrapedAt_idx" ON "price_snapshots"("routeId", "scrapedAt");

-- CreateIndex
CREATE INDEX "search_logs_routeId_createdAt_idx" ON "search_logs"("routeId", "createdAt");

-- CreateIndex
CREATE INDEX "search_logs_status_createdAt_idx" ON "search_logs"("status", "createdAt");

-- CreateIndex
CREATE INDEX "alerts_sent_routeId_fingerprintHash_sentAt_idx" ON "alerts_sent"("routeId", "fingerprintHash", "sentAt");

-- AddForeignKey
ALTER TABLE "price_snapshots" ADD CONSTRAINT "price_snapshots_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_logs" ADD CONSTRAINT "search_logs_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts_sent" ADD CONSTRAINT "alerts_sent_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

