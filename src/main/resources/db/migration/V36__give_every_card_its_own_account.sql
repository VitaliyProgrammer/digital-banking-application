-- Every card has its own account: its own IBAN, its own money, its own history. Until now a client had one account per
-- currency and all their cards in it shared one balance.

-- The currency of a card's account, repeated here so that the index below can use it. An account never changes currency.
ALTER TABLE cards ADD COLUMN currency VARCHAR(3);
UPDATE cards c SET currency = a.currency FROM accounts a WHERE a.id = c.account_id;
ALTER TABLE cards ALTER COLUMN currency SET NOT NULL;
ALTER TABLE cards ADD CONSTRAINT ck_cards_currency CHECK (currency IN ('UAH', 'USD', 'EUR'));

DROP INDEX uq_accounts_client_currency;
CREATE INDEX ix_accounts_owner ON accounts (owner_id) WHERE owner_id IS NOT NULL;

-- Cards that share an account: the UNIVERSAL one stays (a credit limit lives with it), or else the oldest. The account
-- keeps its money and its history, because the bank cannot know whose card which part of the money is. Each of the
-- other cards gets a new empty account.
CREATE TEMPORARY TABLE cards_to_move ON COMMIT DROP AS
SELECT ranked.id AS card_id, gen_random_uuid() AS account_id, ranked.owner_id, ranked.currency,
       '300999' || lpad(floor(random() * 1e9)::bigint::text, 9, '0')
                || lpad(floor(random() * 1e10)::bigint::text, 10, '0') AS bban
FROM (SELECT c.*, row_number() OVER (PARTITION BY c.account_id
                                     ORDER BY (c.type = 'UNIVERSAL') DESC, c.created_at, c.id) AS place
      FROM cards c
      WHERE c.status <> 'CLOSED') ranked
WHERE ranked.place > 1;

-- The same IBAN as IbanGenerator makes: check digits by ISO 13616 (mod 97), "301000" is "UA00" in digits.
INSERT INTO accounts (id, owner_id, number, currency, type, status, balance, created_at)
SELECT account_id, owner_id,
       'UA' || lpad((98 - (bban || '301000')::numeric % 97)::int::text, 2, '0') || bban,
       currency, 'CLIENT', 'ACTIVE', 0, now()
FROM cards_to_move;

UPDATE cards c SET account_id = moved.account_id FROM cards_to_move moved WHERE moved.card_id = c.id;

-- One open card on an account, and one open card of each type in each currency per client.
DROP INDEX uq_cards_account_type_open;
CREATE UNIQUE INDEX uq_cards_account_open ON cards (account_id) WHERE status <> 'CLOSED';
CREATE UNIQUE INDEX uq_cards_owner_type_currency_open ON cards (owner_id, type, currency) WHERE status <> 'CLOSED';
