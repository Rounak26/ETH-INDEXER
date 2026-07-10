CREATE TABLE "BinanceUsers" (
    id SERIAL PRIMARY KEY,
    username VARCHAR(64) UNIQUE NOT NULL,
    "passwordHash" VARCHAR(256) NOT NULL,
    "depositAddress" VARCHAR(42) UNIQUE NOT NULL,
    balance VARCHAR(78) NOT NULL
);
