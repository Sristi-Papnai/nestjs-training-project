-- ===============================
--  MIGRATION #2 – REMAINING TABLES
-- ===============================


-- ======================================
-- 1.3 API KEYS
-- ======================================
CREATE TABLE "public"."api_keys" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "public"."tenants"("id"),
  "name" TEXT NOT NULL,
  "prefix" TEXT NOT NULL,
  "secret_hash" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "last_used_at" TIMESTAMPTZ
);


-- ======================================
-- 1.4 USAGE (DAILY + MONTHLY)
-- ======================================

CREATE TABLE "public"."usage_daily" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "public"."tenants"("id"),
  "day" DATE NOT NULL,
  "api_count" INT NOT NULL DEFAULT 0,
  "event_count" INT NOT NULL DEFAULT 0,
  "webhook_deliveries" INT NOT NULL DEFAULT 0,
  UNIQUE ("tenant_id", "day")
);

CREATE TABLE "public"."usage_monthly" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "public"."tenants"("id"),
  "month_year" TEXT NOT NULL,
  "api_count" INT NOT NULL DEFAULT 0,
  "event_count" INT NOT NULL DEFAULT 0,
  "webhook_deliveries" INT NOT NULL DEFAULT 0,
  "soft_limit_triggered" BOOLEAN NOT NULL DEFAULT FALSE,
  "hard_limit_triggered" BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE ("tenant_id", "month_year")
);


-- ======================================
-- 1.5 IDEMPOTENT INGESTION
-- ======================================
CREATE TABLE "public"."ingest_events" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "public"."tenants"("id"),
  "api_key_id" UUID NOT NULL REFERENCES "public"."api_keys"("id"),
  "idempotency_key" TEXT NOT NULL,
  "ingested_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("tenant_id", "api_key_id", "idempotency_key")
);


-- ======================================
-- 1.6 INVOICES
-- ======================================

CREATE TABLE "public"."invoices" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "public"."tenants"("id"),
  "period_month_year" TEXT NOT NULL,
  "status" TEXT NOT NULL CHECK ("status" IN ('DRAFT','FINALIZED','CLOSED')),
  "subtotal_minor" BIGINT NOT NULL DEFAULT 0,
  "overage_minor" BIGINT NOT NULL DEFAULT 0,
  "total_minor" BIGINT NOT NULL DEFAULT 0,
  "generated_at" TIMESTAMPTZ,
  "finalized_at" TIMESTAMPTZ,
  "closed_at" TIMESTAMPTZ,
  UNIQUE ("tenant_id", "period_month_year")
);

CREATE TABLE "public"."invoice_line_items" (
  "id" UUID PRIMARY KEY,
  "invoice_id" UUID NOT NULL REFERENCES "public"."invoices"("id"),
  "description" TEXT NOT NULL,
  "quantity" BIGINT NOT NULL,
  "unit_price_minor" BIGINT NOT NULL,
  "amount_minor" BIGINT NOT NULL
);


-- ======================================
-- 1.7 WEBHOOKS
-- ======================================

CREATE TABLE "public"."webhook_endpoints" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "public"."tenants"("id"),
  "url" TEXT NOT NULL,
  "secret" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE "public"."webhook_deliveries" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "public"."tenants"("id"),
  "endpoint_id" UUID NOT NULL REFERENCES "public"."webhook_endpoints"("id"),
  "event_type" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL CHECK ("status" IN ('PENDING','SUCCESS','FAILED')),
  "attempt_count" INT NOT NULL DEFAULT 0,
  "last_attempt_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ DEFAULT NOW()
);
