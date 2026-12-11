-- CreateTable
CREATE TABLE "import_shipments" (
    "lot_id" TEXT NOT NULL PRIMARY KEY,
    "supplier" TEXT NOT NULL,
    "shipment_reference" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "import_shipment_lines" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lot_id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    CONSTRAINT "import_shipment_lines_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "import_shipments" ("lot_id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "import_shipments_shipment_reference_key" ON "import_shipments"("shipment_reference");

-- CreateIndex
CREATE INDEX "import_shipment_lines_lot_id_idx" ON "import_shipment_lines"("lot_id");
