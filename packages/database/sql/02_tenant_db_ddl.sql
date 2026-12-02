-- =====================================================================
-- PART 2: TENANT DATABASE DDL (15 tables)
-- =====================================================================

BEGIN;

-- 1. users
CREATE TABLE users (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name         VARCHAR(100) NOT NULL,
    last_name          VARCHAR(100),
    email              VARCHAR(255) NOT NULL,
    phone              VARCHAR(15),
    password_hash      VARCHAR(255) NOT NULL,
    gender             VARCHAR(10),
    date_of_birth      DATE,
    profile_image_url  VARCHAR(500),
    role               VARCHAR(20)  NOT NULL DEFAULT 'CUSTOMER',
    status             VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    is_email_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
    is_phone_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
    last_login_at      TIMESTAMPTZ,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_users_email           UNIQUE (email),
    CONSTRAINT uq_users_phone           UNIQUE (phone),
    CONSTRAINT ck_users_email_lowercase CHECK (email = LOWER(email)),
    CONSTRAINT ck_users_phone           CHECK (phone ~ '^[0-9]{10,15}$'),
    CONSTRAINT ck_users_gender          CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
    CONSTRAINT ck_users_role            CHECK (role IN ('CUSTOMER', 'ADMIN')),
    CONSTRAINT ck_users_status          CHECK (status IN ('ACTIVE', 'INACTIVE', 'BLOCKED'))
);

-- 2. addresses
CREATE TABLE addresses (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    address_type   VARCHAR(10)  NOT NULL DEFAULT 'HOME',
    full_name      VARCHAR(150) NOT NULL,
    phone          VARCHAR(15)  NOT NULL,
    address_line1  VARCHAR(200) NOT NULL,
    address_line2  VARCHAR(200),
    landmark       VARCHAR(150),
    city           VARCHAR(100) NOT NULL,
    state          VARCHAR(100) NOT NULL,
    postal_code    VARCHAR(6)   NOT NULL,
    country        VARCHAR(50)  NOT NULL DEFAULT 'India',
    is_default     BOOLEAN      NOT NULL DEFAULT FALSE,
    status         VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT ck_addresses_type        CHECK (address_type IN ('HOME', 'WORK', 'OTHER')),
    CONSTRAINT ck_addresses_phone       CHECK (phone ~ '^[0-9]{10,15}$'),
    CONSTRAINT ck_addresses_postal_code CHECK (postal_code ~ '^[1-9][0-9]{5}$'),
    CONSTRAINT ck_addresses_status      CHECK (status IN ('ACTIVE', 'DELETED'))
);

-- 3. categories
CREATE TABLE categories (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id    BIGINT REFERENCES categories (id) ON DELETE RESTRICT,
    name         VARCHAR(100) NOT NULL,
    slug         VARCHAR(120) NOT NULL,
    description  TEXT,
    image_url    VARCHAR(500),
    sort_order   INTEGER      NOT NULL DEFAULT 0,
    status       VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_categories_slug   UNIQUE (slug),
    CONSTRAINT ck_categories_parent CHECK (parent_id IS NULL OR parent_id <> id),
    CONSTRAINT ck_categories_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

-- 4. brands
CREATE TABLE brands (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    slug         VARCHAR(120) NOT NULL,
    description  TEXT,
    logo_url     VARCHAR(500),
    status       VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_brands_name   UNIQUE (name),
    CONSTRAINT uq_brands_slug   UNIQUE (slug),
    CONSTRAINT ck_brands_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

-- 5. coupons
CREATE TABLE coupons (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code                 VARCHAR(30)   NOT NULL,
    description          VARCHAR(255),
    discount_type        VARCHAR(12)   NOT NULL,
    discount_value       NUMERIC(10,2) NOT NULL,
    max_discount_amount  NUMERIC(10,2),
    min_order_amount     NUMERIC(10,2) NOT NULL DEFAULT 0,
    usage_limit          INTEGER,
    used_count           INTEGER       NOT NULL DEFAULT 0,
    starts_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    expires_at           TIMESTAMPTZ   NOT NULL,
    status               VARCHAR(10)   NOT NULL DEFAULT 'ACTIVE',
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_coupons_code          UNIQUE (code),
    CONSTRAINT ck_coupons_code          CHECK (code = UPPER(code)),
    CONSTRAINT ck_coupons_type          CHECK (discount_type IN ('PERCENTAGE', 'FIXED')),
    CONSTRAINT ck_coupons_value         CHECK (discount_value > 0),
    CONSTRAINT ck_coupons_percent       CHECK (discount_type <> 'PERCENTAGE' OR discount_value <= 100),
    CONSTRAINT ck_coupons_max_discount  CHECK (max_discount_amount IS NULL OR max_discount_amount > 0),
    CONSTRAINT ck_coupons_min_order     CHECK (min_order_amount >= 0),
    CONSTRAINT ck_coupons_usage         CHECK (usage_limit IS NULL OR (usage_limit > 0 AND used_count <= usage_limit)),
    CONSTRAINT ck_coupons_used_count    CHECK (used_count >= 0),
    CONSTRAINT ck_coupons_dates         CHECK (expires_at > starts_at),
    CONSTRAINT ck_coupons_status        CHECK (status IN ('ACTIVE', 'INACTIVE', 'EXPIRED'))
);

-- 6. products
CREATE TABLE products (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id  BIGINT        NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
    brand_id     BIGINT        REFERENCES brands (id) ON DELETE RESTRICT,
    name         VARCHAR(200)  NOT NULL,
    slug         VARCHAR(220)  NOT NULL,
    description  TEXT,
    image_url    VARCHAR(500),
    hsn_code     VARCHAR(8),
    gst_percent  NUMERIC(5,2)  NOT NULL DEFAULT 18.00,
    status       VARCHAR(10)   NOT NULL DEFAULT 'ACTIVE',
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_products_slug   UNIQUE (slug),
    CONSTRAINT ck_products_hsn    CHECK (hsn_code ~ '^[0-9]{4,8}$'),
    CONSTRAINT ck_products_gst    CHECK (gst_percent BETWEEN 0 AND 50),
    CONSTRAINT ck_products_status CHECK (status IN ('DRAFT', 'ACTIVE', 'INACTIVE'))
);

-- 7. product_variants
CREATE TABLE product_variants (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id     BIGINT        NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    sku            VARCHAR(50)   NOT NULL,
    variant_name   VARCHAR(150)  NOT NULL,
    unit           VARCHAR(10)   NOT NULL DEFAULT 'PIECE',
    unit_quantity  NUMERIC(10,3) NOT NULL DEFAULT 1,
    mrp            NUMERIC(10,2) NOT NULL,
    selling_price  NUMERIC(10,2) NOT NULL,
    status         VARCHAR(10)   NOT NULL DEFAULT 'ACTIVE',
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_product_variants_sku  UNIQUE (sku),
    CONSTRAINT uq_product_variants_name UNIQUE (product_id, variant_name),
    CONSTRAINT ck_product_variants_unit CHECK (unit IN
        ('PIECE', 'PACKET', 'BOX', 'KG', 'GRAM', 'LITRE', 'ML', 'DOZEN', 'METER')),
    CONSTRAINT ck_product_variants_unit_quantity CHECK (unit_quantity > 0),
    CONSTRAINT ck_product_variants_mrp           CHECK (mrp > 0),
    CONSTRAINT ck_product_variants_price         CHECK (selling_price >= 0 AND selling_price <= mrp),
    CONSTRAINT ck_product_variants_status        CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

-- 8. inventory
CREATE TABLE inventory (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    variant_id          BIGINT      NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
    quantity_on_hand    INTEGER     NOT NULL DEFAULT 0,
    reserved_quantity   INTEGER     NOT NULL DEFAULT 0,
    low_stock_threshold INTEGER     NOT NULL DEFAULT 10,
    last_restocked_at   TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_inventory_variant      UNIQUE (variant_id),
    CONSTRAINT ck_inventory_on_hand      CHECK (quantity_on_hand >= 0),
    CONSTRAINT ck_inventory_reserved     CHECK (reserved_quantity >= 0 AND reserved_quantity <= quantity_on_hand),
    CONSTRAINT ck_inventory_low_stock    CHECK (low_stock_threshold >= 0)
);

-- 9. carts
CREATE TABLE carts (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    coupon_id   BIGINT      REFERENCES coupons (id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_carts_user UNIQUE (user_id)
);

-- 10. cart_items
CREATE TABLE cart_items (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cart_id     BIGINT      NOT NULL REFERENCES carts (id) ON DELETE CASCADE,
    variant_id  BIGINT      NOT NULL REFERENCES product_variants (id) ON DELETE CASCADE,
    quantity    INTEGER     NOT NULL DEFAULT 1,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_cart_items_cart_variant UNIQUE (cart_id, variant_id),
    CONSTRAINT ck_cart_items_quantity     CHECK (quantity > 0)
);

-- 11. wishlists
CREATE TABLE wishlists (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    product_id  BIGINT      NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_wishlists_user_product UNIQUE (user_id, product_id)
);

-- 12. orders
CREATE TABLE orders (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_number          VARCHAR(30)   NOT NULL,
    user_id               BIGINT        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    shipping_address_id   BIGINT        NOT NULL REFERENCES addresses (id) ON DELETE RESTRICT,
    coupon_id             BIGINT        REFERENCES coupons (id) ON DELETE RESTRICT,
    status                VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    subtotal_amount       NUMERIC(12,2) NOT NULL,
    discount_amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
    shipping_fee          NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount            NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_amount          NUMERIC(12,2) NOT NULL,
    currency              CHAR(3)       NOT NULL DEFAULT 'INR',
    delivered_at          TIMESTAMPTZ,
    cancelled_at          TIMESTAMPTZ,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_orders_order_number UNIQUE (order_number),
    CONSTRAINT ck_orders_status       CHECK (status IN
        ('PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED')),
    CONSTRAINT ck_orders_amounts      CHECK (
        subtotal_amount >= 0 AND discount_amount >= 0 AND shipping_fee >= 0 AND tax_amount >= 0
        AND discount_amount <= subtotal_amount
        AND total_amount = subtotal_amount - discount_amount + shipping_fee)
);

-- 13. order_items
CREATE TABLE order_items (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id       BIGINT        NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    variant_id     BIGINT        NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    product_name   VARCHAR(200)  NOT NULL,
    variant_name   VARCHAR(150)  NOT NULL,
    sku            VARCHAR(50)   NOT NULL,
    quantity       INTEGER       NOT NULL,
    unit_price     NUMERIC(10,2) NOT NULL,
    gst_percent    NUMERIC(5,2)  NOT NULL DEFAULT 0,
    tax_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
    line_total     NUMERIC(12,2) NOT NULL,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_order_items_order_variant UNIQUE (order_id, variant_id),
    CONSTRAINT ck_order_items_quantity      CHECK (quantity > 0),
    CONSTRAINT ck_order_items_unit_price    CHECK (unit_price >= 0),
    CONSTRAINT ck_order_items_tax           CHECK (tax_amount >= 0 AND tax_amount <= line_total),
    CONSTRAINT ck_order_items_line_total    CHECK (line_total = unit_price * quantity)
);

-- 14. payments
CREATE TABLE payments (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id         BIGINT        NOT NULL REFERENCES orders (id) ON DELETE RESTRICT,
    payment_method   VARCHAR(20)   NOT NULL,
    status           VARCHAR(10)   NOT NULL DEFAULT 'PENDING',
    amount           NUMERIC(12,2) NOT NULL,
    gateway_name     VARCHAR(50),
    transaction_id   VARCHAR(100),
    failure_reason   VARCHAR(255),
    paid_at          TIMESTAMPTZ,
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_payments_transaction_id UNIQUE (transaction_id),
    CONSTRAINT ck_payments_method         CHECK (payment_method IN
        ('UPI', 'CREDIT_CARD', 'DEBIT_CARD', 'NET_BANKING', 'WALLET', 'COD')),
    CONSTRAINT ck_payments_status         CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')),
    CONSTRAINT ck_payments_amount         CHECK (amount > 0),
    CONSTRAINT ck_payments_paid_at        CHECK (status NOT IN ('SUCCESS', 'REFUNDED') OR paid_at IS NOT NULL)
);

-- 15. reviews
CREATE TABLE reviews (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id            BIGINT       NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    user_id               BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    rating                SMALLINT     NOT NULL,
    title                 VARCHAR(150),
    comment               TEXT,
    is_verified_purchase  BOOLEAN      NOT NULL DEFAULT FALSE,
    status                VARCHAR(10)  NOT NULL DEFAULT 'APPROVED',
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_reviews_product_user UNIQUE (product_id, user_id),
    CONSTRAINT ck_reviews_rating       CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT ck_reviews_status       CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))
);

COMMIT;
