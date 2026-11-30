-- CreateTable
CREATE TABLE "received_events" (
    "source" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "received_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("source", "event_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "received_events_order_id_key" ON "received_events"("order_id");

-- CreateTable
CREATE TABLE "order_views" (
    "order_id" TEXT NOT NULL PRIMARY KEY,
    "view_json" TEXT NOT NULL,
    "updated_at" DATETIME NOT NULL
);
