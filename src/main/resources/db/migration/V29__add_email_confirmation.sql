-- The client proves that the email is theirs. Until then they may look around and top up, but not send money out.
ALTER TABLE users ADD COLUMN email_confirmed_at TIMESTAMPTZ;

-- Clients from before this rule keep working as they did.
UPDATE users SET email_confirmed_at = created_at;

-- Links from the confirmation emails. Only the SHA-256 of a token is stored. There is no used_at: opening the link
-- again changes nothing, so it does not have to be one-time.
CREATE TABLE email_confirmation_tokens
(
    id         UUID PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES users (id),
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,

    CONSTRAINT uq_email_confirmation_tokens_hash UNIQUE (token_hash)
);
