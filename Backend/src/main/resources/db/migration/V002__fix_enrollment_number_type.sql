-- Fix: enrollment_number was stored as bytea instead of varchar, causing
-- "function lower(bytea) does not exist" when searching enrollments.
-- Safe on re-run: the USING cast handles both bytea and varchar sources.
ALTER TABLE enrollments
    ALTER COLUMN enrollment_number TYPE varchar(50)
        USING encode(enrollment_number::bytea, 'escape');