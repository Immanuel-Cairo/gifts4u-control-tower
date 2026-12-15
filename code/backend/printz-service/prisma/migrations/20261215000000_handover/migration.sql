-- CreateTable
CREATE TABLE "print_jobs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order_id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "design_url" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "received_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "printing_started_at" DATETIME,
    "ready_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "print_job_status_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "print_job_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "changed_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "changed_by_id" TEXT NOT NULL,
    CONSTRAINT "print_job_status_history_print_job_id_fkey" FOREIGN KEY ("print_job_id") REFERENCES "print_jobs" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PendingDesign" (
    "itemId" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "designUrl" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "print_jobs_item_id_key" ON "print_jobs"("item_id");
