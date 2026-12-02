-- =====================================================================
-- PART 4: OTP STORE (for Forgot Password / Email Verification)
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS otp_store (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email       VARCHAR(255) NOT NULL,
    otp         VARCHAR(10)  NOT NULL,
    purpose     VARCHAR(30)  NOT NULL DEFAULT 'RESET_PASSWORD',
    is_used     BOOLEAN      NOT NULL DEFAULT FALSE,
    expires_at  TIMESTAMPTZ  NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT ck_otp_store_email_lowercase CHECK (email = LOWER(email)),
    CONSTRAINT ck_otp_store_purpose         CHECK (purpose IN ('RESET_PASSWORD', 'VERIFY_EMAIL'))
);

CREATE INDEX IF NOT EXISTS idx_otp_store_email_purpose ON otp_store (email, purpose, created_at DESC);

COMMIT;
