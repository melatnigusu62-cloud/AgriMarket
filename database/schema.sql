CREATE TABLE users (
    user_id       BIGSERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone         VARCHAR(30)  NOT NULL,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN', 'SELLER', 'BUYER')),
    location      VARCHAR(120) NOT NULL DEFAULT 'Injibara',
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    category_id   BIGSERIAL PRIMARY KEY,
    category_name VARCHAR(80)  NOT NULL UNIQUE,
    description   TEXT,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    product_id    BIGSERIAL PRIMARY KEY,
    seller_id     BIGINT         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category_id   BIGINT         NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
    product_name  VARCHAR(150)   NOT NULL,
    description   TEXT,
    price         NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    quantity      INTEGER        NOT NULL CHECK (quantity >= 0),
    unit          VARCHAR(30)    NOT NULL DEFAULT 'kg',
    location      VARCHAR(120)   NOT NULL DEFAULT 'Injibara',
    image_path    VARCHAR(255),
    created_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
    order_id      BIGSERIAL PRIMARY KEY,
    buyer_id      BIGINT         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    product_id    BIGINT         NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    quantity      INTEGER        NOT NULL CHECK (quantity > 0),
    total_price   NUMERIC(12, 2) NOT NULL CHECK (total_price >= 0),
    status        VARCHAR(20)    NOT NULL DEFAULT 'PENDING'
                  CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED')),
    notes         TEXT,
    order_date    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
    notification_id BIGSERIAL PRIMARY KEY,
    user_id         BIGINT      NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    order_id        BIGINT      REFERENCES orders(order_id) ON DELETE SET NULL,
    message         TEXT        NOT NULL,
    channel         VARCHAR(20) NOT NULL DEFAULT 'TCP' CHECK (channel IN ('TCP', 'UDP', 'SYSTEM')),
    is_read         BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reports (
    report_id      BIGSERIAL PRIMARY KEY,
    admin_id       BIGINT      NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    report_type    VARCHAR(60) NOT NULL,
    summary_json   TEXT        NOT NULL,
    generated_date TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);