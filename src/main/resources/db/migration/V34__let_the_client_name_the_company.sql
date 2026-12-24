-- No list has every company of every country, so in every service of a home the client may type the company instead of
-- choosing it. Such a bill goes to one entry per service and currency, and the payment keeps the typed name.
ALTER TABLE providers ADD COLUMN named_by_client BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE providers SET named_by_client = TRUE WHERE category = 'OTHER';

INSERT INTO providers (id, code, name, category, currency, active, named_by_client)
SELECT gen_random_uuid(), 'own-' || lower(category) || '-' || lower(currency), 'Інше підприємство (demo)', category,
       currency, TRUE, TRUE
FROM unnest(ARRAY ['ELECTRICITY', 'WATER', 'GAS', 'HEATING', 'INTERNET', 'TV', 'WASTE', 'METERS']) AS category
         CROSS JOIN unnest(ARRAY ['UAH', 'USD', 'EUR']) AS currency;

-- A service from the list needs only the name of the company; OTHER needs the name of the service too.
ALTER TABLE payments DROP CONSTRAINT ck_payments_named_service;
ALTER TABLE payments ADD CONSTRAINT ck_payments_named_service
    CHECK ((service_name IS NULL OR company_name IS NOT NULL)
        AND (company_name IS NULL OR type = 'BILL_PAYMENT'));
