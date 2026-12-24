-- More bills of a home: television, waste, meters, and OTHER, which the client names in their own words, because
-- no list knows every service of every country.
ALTER TABLE providers DROP CONSTRAINT ck_providers_category;
ALTER TABLE providers ADD CONSTRAINT ck_providers_category
    CHECK (category IN ('ELECTRICITY', 'WATER', 'GAS', 'HEATING', 'INTERNET', 'TV', 'WASTE', 'METERS', 'OTHER', 'MOBILE'));

-- What was paid and to whom, as typed by the client. Only for OTHER: every other category has a named provider.
ALTER TABLE payments ADD COLUMN service_name VARCHAR(60);
ALTER TABLE payments ADD COLUMN company_name VARCHAR(100);
ALTER TABLE payments ADD CONSTRAINT ck_payments_named_service
    CHECK ((service_name IS NULL) = (company_name IS NULL)
        AND (service_name IS NULL OR type = 'BILL_PAYMENT'));

INSERT INTO providers (id, code, name, category, currency, active)
VALUES (gen_random_uuid(), 'city-tv', 'Міське телебачення (demo)', 'TV', 'UAH', TRUE),
       (gen_random_uuid(), 'sky-view', 'Супутник ТБ (demo)', 'TV', 'UAH', TRUE),
       (gen_random_uuid(), 'home-screen', 'Домашній екран (demo)', 'TV', 'UAH', TRUE),
       (gen_random_uuid(), 'clean-city', 'Чисте місто (demo)', 'WASTE', 'UAH', TRUE),
       (gen_random_uuid(), 'eco-waste', 'ЕкоВивіз (demo)', 'WASTE', 'UAH', TRUE),
       (gen_random_uuid(), 'green-yard', 'Зелений двір (demo)', 'WASTE', 'UAH', TRUE),
       (gen_random_uuid(), 'meter-service', 'Сервіс лічильників (demo)', 'METERS', 'UAH', TRUE),
       (gen_random_uuid(), 'exact-meter', 'Точний облік (demo)', 'METERS', 'UAH', TRUE),
       (gen_random_uuid(), 'meter-check', 'Повірка Плюс (demo)', 'METERS', 'UAH', TRUE),
       (gen_random_uuid(), 'other-uah', 'Інше підприємство (demo)', 'OTHER', 'UAH', TRUE),
       (gen_random_uuid(), 'other-usd', 'Other company (demo)', 'OTHER', 'USD', TRUE),
       (gen_random_uuid(), 'other-eur', 'Other company (demo)', 'OTHER', 'EUR', TRUE),

       -- A home abroad is paid for from a dollar or a euro card. All of these companies are fictional too.
       (gen_random_uuid(), 'metro-electric', 'Metro Electric (demo)', 'ELECTRICITY', 'USD', TRUE),
       (gen_random_uuid(), 'bright-power', 'Bright Power (demo)', 'ELECTRICITY', 'USD', TRUE),
       (gen_random_uuid(), 'lakeside-water', 'Lakeside Water (demo)', 'WATER', 'USD', TRUE),
       (gen_random_uuid(), 'county-water', 'County Water (demo)', 'WATER', 'USD', TRUE),
       (gen_random_uuid(), 'prairie-gas', 'Prairie Gas (demo)', 'GAS', 'USD', TRUE),
       (gen_random_uuid(), 'hearth-gas', 'Hearth Gas (demo)', 'GAS', 'USD', TRUE),
       (gen_random_uuid(), 'district-steam', 'District Steam (demo)', 'HEATING', 'USD', TRUE),
       (gen_random_uuid(), 'cozy-heat', 'Cozy Heat (demo)', 'HEATING', 'USD', TRUE),
       (gen_random_uuid(), 'coast-fiber', 'Coast Fiber (demo)', 'INTERNET', 'USD', TRUE),
       (gen_random_uuid(), 'swift-net', 'Swift Net (demo)', 'INTERNET', 'USD', TRUE),
       (gen_random_uuid(), 'prime-cable', 'Prime Cable TV (demo)', 'TV', 'USD', TRUE),
       (gen_random_uuid(), 'home-channels', 'Home Channels (demo)', 'TV', 'USD', TRUE),
       (gen_random_uuid(), 'tidy-town', 'Tidy Town Waste (demo)', 'WASTE', 'USD', TRUE),
       (gen_random_uuid(), 'curbside', 'Curbside Pickup (demo)', 'WASTE', 'USD', TRUE),
       (gen_random_uuid(), 'meter-care', 'Meter Care (demo)', 'METERS', 'USD', TRUE),
       (gen_random_uuid(), 'true-meter', 'True Meter (demo)', 'METERS', 'USD', TRUE),

       (gen_random_uuid(), 'euro-strom', 'Euro Strom (demo)', 'ELECTRICITY', 'EUR', TRUE),
       (gen_random_uuid(), 'lumen-energia', 'Lumen Energia (demo)', 'ELECTRICITY', 'EUR', TRUE),
       (gen_random_uuid(), 'aqua-stadt', 'Aqua Stadt (demo)', 'WATER', 'EUR', TRUE),
       (gen_random_uuid(), 'eau-claire', 'Eau Claire (demo)', 'WATER', 'EUR', TRUE),
       (gen_random_uuid(), 'gas-direkt', 'Gas Direkt (demo)', 'GAS', 'EUR', TRUE),
       (gen_random_uuid(), 'gaz-maison', 'Gaz Maison (demo)', 'GAS', 'EUR', TRUE),
       (gen_random_uuid(), 'warme-haus', 'Wärme Haus (demo)', 'HEATING', 'EUR', TRUE),
       (gen_random_uuid(), 'calor-casa', 'Calor Casa (demo)', 'HEATING', 'EUR', TRUE),
       (gen_random_uuid(), 'glasfaser-eins', 'Glasfaser Eins (demo)', 'INTERNET', 'EUR', TRUE),
       (gen_random_uuid(), 'fibra-rapida', 'Fibra Rapida (demo)', 'INTERNET', 'EUR', TRUE),
       (gen_random_uuid(), 'tele-heim', 'Tele Heim (demo)', 'TV', 'EUR', TRUE),
       (gen_random_uuid(), 'canal-foyer', 'Canal Foyer (demo)', 'TV', 'EUR', TRUE),
       (gen_random_uuid(), 'rein-stadt', 'Rein Stadt (demo)', 'WASTE', 'EUR', TRUE),
       (gen_random_uuid(), 'ville-propre', 'Ville Propre (demo)', 'WASTE', 'EUR', TRUE),
       (gen_random_uuid(), 'zahler-dienst', 'Zähler Dienst (demo)', 'METERS', 'EUR', TRUE),
       (gen_random_uuid(), 'compteur-net', 'Compteur Net (demo)', 'METERS', 'EUR', TRUE);
