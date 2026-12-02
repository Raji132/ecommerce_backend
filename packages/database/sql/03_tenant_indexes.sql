-- =====================================================================
-- PART 3: INDEXES (tenant database)
-- =====================================================================

BEGIN;

CREATE INDEX idx_addresses_user_id ON addresses (user_id);
CREATE UNIQUE INDEX uq_addresses_one_default_per_user
    ON addresses (user_id) WHERE is_default AND status = 'ACTIVE';

CREATE INDEX idx_categories_parent_id ON categories (parent_id);

CREATE INDEX idx_products_category_id_status ON products (category_id, status);
CREATE INDEX idx_products_brand_id           ON products (brand_id);

CREATE INDEX idx_coupons_status_expires_at ON coupons (status, expires_at);

CREATE INDEX idx_carts_coupon_id        ON carts (coupon_id);
CREATE INDEX idx_cart_items_variant_id  ON cart_items (variant_id);
CREATE INDEX idx_wishlists_product_id   ON wishlists (product_id);

CREATE INDEX idx_orders_user_id_created_at   ON orders (user_id, created_at DESC);
CREATE INDEX idx_orders_status_created_at    ON orders (status, created_at DESC);
CREATE INDEX idx_orders_shipping_address_id  ON orders (shipping_address_id);
CREATE INDEX idx_orders_coupon_id            ON orders (coupon_id);

CREATE INDEX idx_order_items_variant_id ON order_items (variant_id);

CREATE INDEX idx_payments_order_id ON payments (order_id);
CREATE INDEX idx_payments_status   ON payments (status);

CREATE INDEX idx_reviews_user_id ON reviews (user_id);

COMMIT;
