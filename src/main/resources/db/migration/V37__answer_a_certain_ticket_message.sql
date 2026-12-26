-- A message may answer a certain earlier one, as in any chat. Set once, together with the message.
ALTER TABLE ticket_messages
    ADD COLUMN reply_to_id UUID,
    ADD CONSTRAINT uq_ticket_messages_ticket_id UNIQUE (ticket_id, id),
    -- Both columns: a message of another client's ticket can never be quoted.
    ADD CONSTRAINT fk_ticket_messages_reply_to
        FOREIGN KEY (ticket_id, reply_to_id) REFERENCES ticket_messages (ticket_id, id);
