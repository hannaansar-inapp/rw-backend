-- Reverses only the additive change in this migration.
-- Drops the ReadingListEntry table; its indexes and foreign keys go with it.
-- No existing table or column is touched.
DROP TABLE "ReadingListEntry";
