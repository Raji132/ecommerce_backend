-- =====================================================================
-- PART 1: MASTER DATABASE DDL
-- =====================================================================

BEGIN;

CREATE TABLE tenants (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- Shop identity
    shop_code         VARCHAR(50)  NOT NULL,
    shop_name         VARCHAR(150) NOT NULL,
    owner_name        VARCHAR(150) NOT NULL,
    owner_email       VARCHAR(255) NOT NULL,
    owner_phone       VARCHAR(15),
    gstin             VARCHAR(15),

    -- How customers reach the shop
    subdomain         VARCHAR(100) NOT NULL,
    custom_domain     VARCHAR(255),

    -- Where the shop's own database lives
    db_host           VARCHAR(255) NOT NULL,
    db_port           INTEGER      NOT NULL DEFAULT 5432,
    db_name           VARCHAR(100) NOT NULL,
    db_user           VARCHAR(100) NOT NULL,
    db_secret_ref     VARCHAR(255) NOT NULL,
    schema_version    VARCHAR(20)  NOT NULL DEFAULT '1.0.0',

    status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_tenants_shop_code     UNIQUE (shop_code),
    CONSTRAINT uq_tenants_subdomain     UNIQUE (subdomain),
    CONSTRAINT uq_tenants_custom_domain UNIQUE (custom_domain),
    CONSTRAINT uq_tenants_database      UNIQUE (db_host, db_port, db_name),
    CONSTRAINT ck_tenants_shop_code     CHECK (shop_code ~ '^[a-z0-9_-]+$'),
    CONSTRAINT ck_tenants_subdomain     CHECK (subdomain ~ '^[a-z0-9-]+$'),
    CONSTRAINT ck_tenants_db_port       CHECK (db_port BETWEEN 1 AND 65535),
    CONSTRAINT ck_tenants_gstin         CHECK (gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
    CONSTRAINT ck_tenants_status        CHECK (status IN ('PENDING', 'ACTIVE', 'SUSPENDED', 'CLOSED'))
);

COMMIT;
