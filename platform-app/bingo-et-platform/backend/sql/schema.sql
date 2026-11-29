CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    phone VARCHAR(24) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    otp_code VARCHAR(5),
    otp_expires_at TIMESTAMPTZ,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    preferred_lang VARCHAR(8) NOT NULL DEFAULT 'en',
    total_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    withdrawable_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS receipts (
    receipt_id VARCHAR(64) PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    rail VARCHAR(16) NOT NULL CHECK (rail IN ('telebirr', 'cbe')),
    amount NUMERIC(14, 2) NOT NULL CHECK (amount BETWEEN 10.00 AND 5000.00),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    entry_type VARCHAR(24) NOT NULL CHECK (entry_type IN ('DEPOSIT', 'CARD_BUY', 'WINNER_PAYOUT', 'WITHDRAW')),
    amount NUMERIC(14, 2) NOT NULL,
    balance_after NUMERIC(14, 2) NOT NULL,
    withdrawable_after NUMERIC(14, 2) NOT NULL,
    reference_code VARCHAR(80),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_rounds (
    id BIGSERIAL PRIMARY KEY,
    game_code VARCHAR(32) UNIQUE NOT NULL,
    mode VARCHAR(16) NOT NULL CHECK (mode IN ('fast', 'long')),
    total_pot NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    prize_pool NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    drawn_numbers JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'SELECTING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
