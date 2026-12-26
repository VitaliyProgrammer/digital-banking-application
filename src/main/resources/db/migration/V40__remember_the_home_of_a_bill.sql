-- payer_address is one line for the receipt. The next payment starts from the same home, and its form has separate
-- fields: a line cannot be cut back reliably, because the street has commas of its own.
ALTER TABLE payments
    ADD COLUMN payer_city      VARCHAR(100),
    ADD COLUMN payer_street    VARCHAR(200),
    -- Empty for a private house.
    ADD COLUMN payer_apartment VARCHAR(20),
    ADD CONSTRAINT ck_payments_payer_home CHECK ((payer_city IS NULL) = (payer_street IS NULL));

-- Bills paid before: everything up to the first comma is taken for the city, ", кв. 12" at the end for the flat.
UPDATE payments
SET payer_city      = left(split_part(payer_address, ', ', 1), 100),
    payer_street    = left(regexp_replace(substr(payer_address, length(split_part(payer_address, ', ', 1)) + 3),
                                          ', кв\. .{1,20}$', ''), 200),
    payer_apartment = substring(payer_address from ', кв\. (.{1,20})$')
WHERE payer_address IS NOT NULL;
