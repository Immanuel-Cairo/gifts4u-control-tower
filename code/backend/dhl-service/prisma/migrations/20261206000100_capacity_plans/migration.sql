CREATE TABLE "capacity_plans" (
    "date" TEXT NOT NULL PRIMARY KEY,
    "planned" INTEGER NOT NULL CHECK ("planned" >= 0 AND "planned" <= 1000000),
    "available" INTEGER NOT NULL CHECK ("available" >= 0 AND "available" <= 1000000),
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_by_id" TEXT NOT NULL,
    "updated_at" DATETIME NOT NULL
);
