CREATE TABLE "capacity_exceptions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" TEXT NOT NULL,
    "plan_version" INTEGER NOT NULL,
    "planned" INTEGER NOT NULL,
    "available" INTEGER NOT NULL,
    "shortage" INTEGER NOT NULL CHECK ("shortage" > 0),
    "owner" TEXT NOT NULL,
    "next_action" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payload" TEXT NOT NULL,
    "delivered_at" DATETIME,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT
);
CREATE UNIQUE INDEX "capacity_exceptions_date_plan_version_key" ON "capacity_exceptions"("date", "plan_version");
CREATE INDEX "capacity_exceptions_delivered_at_created_at_idx" ON "capacity_exceptions"("delivered_at", "created_at");
