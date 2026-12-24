-- Bills paid together in one form: each is a payment of its own, the batch gives them one receipt.
ALTER TABLE payments ADD COLUMN batch_id UUID;

-- Who paid and for which address, as typed in the form. A copy, not a link to the profile: people pay for their
-- parents' flat too, and a receipt must not change when the profile does.
ALTER TABLE payments ADD COLUMN payer_name VARCHAR(201);
ALTER TABLE payments ADD COLUMN payer_address VARCHAR(302);

ALTER TABLE payments ADD CONSTRAINT ck_payments_batch_of_bills
    CHECK ((batch_id IS NULL AND payer_name IS NULL AND payer_address IS NULL)
        OR (type = 'BILL_PAYMENT' AND batch_id IS NOT NULL AND payer_name IS NOT NULL AND payer_address IS NOT NULL));

CREATE INDEX ix_payments_batch ON payments (batch_id) WHERE batch_id IS NOT NULL;
