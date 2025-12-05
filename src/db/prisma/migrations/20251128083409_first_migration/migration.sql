-- CreateTable
CREATE TABLE "public"."audit_logs" (
    "id" SERIAL NOT NULL,
    "event_timestamp" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "requested_api" VARCHAR(255),
    "app_version" VARCHAR(50),
    "system_name" VARCHAR(100),
    "system_version" VARCHAR(50),
    "user_agent" TEXT,
    "ip_address" VARCHAR(45),
    "country" VARCHAR(100),
    "host_name" VARCHAR(255),
    "table_name" VARCHAR(100),
    "operation_type" VARCHAR(50),
    "severity" VARCHAR(20),
    "description" TEXT,
    "details" JSONB,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."db_audit_logs" (
    "id" SERIAL NOT NULL,
    "event_timestamp" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "table_name" VARCHAR(100) NOT NULL,
    "operation_type" VARCHAR(10) NOT NULL,
    "db_user" VARCHAR(100),
    "db_name" VARCHAR(100),
    "old_value" JSONB,
    "new_value" JSONB,
    "triggered_by" TEXT DEFAULT CURRENT_USER,

    CONSTRAINT "db_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_audit_logs_country" ON "public"."audit_logs"("country");

-- CreateIndex
CREATE INDEX "idx_audit_logs_event_timestamp" ON "public"."audit_logs"("event_timestamp");

-- CreateIndex
CREATE INDEX "idx_audit_logs_requested_api" ON "public"."audit_logs"("requested_api");

-- CreateIndex
CREATE INDEX "idx_audit_logs_severity" ON "public"."audit_logs"("severity");

-- CreateIndex
CREATE INDEX "idx_audit_logs_table_operation" ON "public"."audit_logs"("table_name", "operation_type");
