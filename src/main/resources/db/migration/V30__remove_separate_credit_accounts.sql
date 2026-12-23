-- The credit limit lives on the client's own UAH account with the UNIVERSAL card (V25). The earlier model, a separate
-- CREDIT account with its own CREDIT card and its own repayments, is gone from the code, so the database refuses it too.
-- If a database still held such a row, adding the CHECK would fail and the migration would roll back: nothing is lost.

ALTER TABLE cards DROP CONSTRAINT ck_cards_type;
ALTER TABLE cards ADD CONSTRAINT ck_cards_type
    CHECK (type IN ('UNIVERSAL', 'BUSINESS', 'PAYROLL', 'STUDENT', 'VIRTUAL'));

ALTER TABLE payments DROP CONSTRAINT ck_payments_type;
ALTER TABLE payments ADD CONSTRAINT ck_payments_type
    CHECK (type IN ('TOP_UP', 'TRANSFER', 'CARD_TRANSFER', 'BILL_PAYMENT', 'EXCHANGE',
                    'SAVINGS_DEPOSIT', 'SAVINGS_WITHDRAWAL', 'TAX_PAYMENT'));

ALTER TABLE accounts DROP CONSTRAINT ck_accounts_type;
ALTER TABLE accounts ADD CONSTRAINT ck_accounts_type
    CHECK (type IN ('CLIENT', 'SAVINGS', 'BUSINESS', 'TAX_RESERVE', 'SETTLEMENT', 'FEE_INCOME', 'HOLD',
                    'FX_POSITION', 'INTEREST_EXPENSE', 'CASHBACK_EXPENSE', 'INTEREST_INCOME'));

ALTER TABLE accounts DROP CONSTRAINT ck_accounts_client_has_owner;
ALTER TABLE accounts ADD CONSTRAINT ck_accounts_client_has_owner
    CHECK ((type IN ('CLIENT', 'SAVINGS', 'BUSINESS', 'TAX_RESERVE')) = (owner_id IS NOT NULL));

ALTER TABLE accounts DROP CONSTRAINT ck_accounts_credit_limit;
ALTER TABLE accounts ADD CONSTRAINT ck_accounts_credit_limit
    CHECK (credit_limit IS NULL OR type = 'CLIENT');

DROP INDEX uq_accounts_bank_type_currency_shard;
CREATE UNIQUE INDEX uq_accounts_bank_type_currency_shard ON accounts (type, currency, shard)
    WHERE type NOT IN ('CLIENT', 'SAVINGS', 'BUSINESS', 'TAX_RESERVE');
