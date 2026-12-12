-- Products table used by the shop and the chat bot
CREATE TABLE IF NOT EXISTS products (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(120)   NOT NULL,
    description TEXT           NOT NULL,
    price       NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    image       VARCHAR(255),
    stock       INTEGER        NOT NULL DEFAULT 0 CHECK (stock >= 0),
    category    VARCHAR(30)    NOT NULL
        CHECK (category IN ('desktop', 'laptop', 'gaming', 'components'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);
