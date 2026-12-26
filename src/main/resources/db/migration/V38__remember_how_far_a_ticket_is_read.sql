-- How far each side has read: the time of the newest message it has seen. Two values per ticket instead of
-- a flag per message, because messages are append-only and are never updated.
ALTER TABLE support_tickets
    ADD COLUMN client_read_up_to TIMESTAMPTZ,
    ADD COLUMN staff_read_up_to  TIMESTAMPTZ;
