-- Drop the otp_tokens purpose CHECK constraint regardless of its auto-generated name,
-- then recreate it with PHONE_VERIFICATION included.
-- Uses a DO block so it works even if the constraint name differs across environments.

DO $$
DECLARE
    constraint_name text;
BEGIN
    -- Find the check constraint on otp_tokens.purpose (there should be exactly one)
    SELECT conname INTO constraint_name
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE t.relname = 'otp_tokens'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%purpose%'
    LIMIT 1;

    IF constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE otp_tokens DROP CONSTRAINT %I', constraint_name);
        RAISE NOTICE 'Dropped constraint: %', constraint_name;
    ELSE
        RAISE NOTICE 'No purpose check constraint found — skipping drop';
    END IF;
END;
$$;

-- Recreate with PHONE_VERIFICATION included
ALTER TABLE otp_tokens
    ADD CONSTRAINT otp_tokens_purpose_check
    CHECK (purpose IN (
        'LOGIN',
        'PASSWORD_RESET',
        'REGISTRATION_EMAIL',
        'REGISTRATION_PHONE',
        'PHONE_VERIFICATION'
    ));