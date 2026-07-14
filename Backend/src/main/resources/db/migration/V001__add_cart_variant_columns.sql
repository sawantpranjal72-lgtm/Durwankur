-- Add variant tracking columns to cart_items
-- Run this BEFORE starting the app (or Hibernate will fail on NOT NULL)

ALTER TABLE cart_items
    ADD COLUMN IF NOT EXISTS variant_id     UUID,
    ADD COLUMN IF NOT EXISTS variant_label  VARCHAR(80),
    ADD COLUMN IF NOT EXISTS unit_price     NUMERIC(12,2);

-- Backfill unit_price for existing rows from product base price
UPDATE cart_items ci
SET unit_price = p.price
FROM products p
WHERE ci.product_id = p.id
  AND ci.unit_price IS NULL;

-- Add offline_seats_booked to course_batches
ALTER TABLE course_batches
    ADD COLUMN IF NOT EXISTS offline_seats_booked INTEGER NOT NULL DEFAULT 0;
