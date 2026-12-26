-- The employee asks "is it resolved?". Until the client answers, the ticket has a time when it closes by itself:
-- otherwise the tickets of clients who never answer would stay in progress forever.
ALTER TABLE support_tickets
    ADD COLUMN closes_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_support_tickets_closes_at CHECK (closes_at IS NULL OR status = 'IN_PROGRESS');

CREATE INDEX ix_support_tickets_closes_at ON support_tickets (closes_at) WHERE closes_at IS NOT NULL;
