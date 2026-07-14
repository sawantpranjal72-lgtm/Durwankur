-- V2: Fix schema drift across the ENTIRE database, not just enrollments/users.
--
-- Root cause (see V1): Hibernate's ddl-auto never alters an existing
-- column's type, so at some point in this project's history multiple
-- String columns got created as bytea instead of varchar, and every entity
-- fix since then has been cosmetic - the live database never caught up.
-- Rather than fix one column at a time and keep hitting this in a new
-- place each week, this migration scans every table in the schema for any
-- column that is bytea and converts it to text - EXCEPT the one column
-- that is genuinely supposed to be binary: invoices.pdf_data (stores PDF
-- bytes, see Invoice.java).
--
-- Safe to run on a database that has already been partially fixed: it only
-- acts on columns that are still bytea, so anything already corrected
-- (manually or by a previous migration) is left alone.
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT table_name, column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND data_type = 'bytea'
          AND NOT (table_name = 'invoices' AND column_name = 'pdf_data')
    LOOP
        RAISE NOTICE 'Converting %.% from bytea to varchar', r.table_name, r.column_name;
        EXECUTE format(
            'ALTER TABLE %I ALTER COLUMN %I TYPE varchar USING convert_from(%I, ''UTF8'')',
            r.table_name, r.column_name, r.column_name
        );
    END LOOP;
END $$;
