-- More than one company per service, so the client chooses who the bill came from. All of them are fictional.
INSERT INTO providers (id, code, name, category, currency, active)
VALUES (gen_random_uuid(), 'region-power', 'Обласна енергокомпанія (demo)', 'ELECTRICITY', 'UAH', TRUE),
       (gen_random_uuid(), 'home-energy', 'ЕнергоДім (demo)', 'ELECTRICITY', 'UAH', TRUE),
       (gen_random_uuid(), 'region-water', 'Обласний водоканал (demo)', 'WATER', 'UAH', TRUE),
       (gen_random_uuid(), 'clear-springs', 'Чисті джерела (demo)', 'WATER', 'UAH', TRUE),
       (gen_random_uuid(), 'region-gas', 'Обласний газ (demo)', 'GAS', 'UAH', TRUE),
       (gen_random_uuid(), 'blue-flame', 'Блакитне полум''я (demo)', 'GAS', 'UAH', TRUE),
       (gen_random_uuid(), 'district-heat', 'Районна котельня (demo)', 'HEATING', 'UAH', TRUE),
       (gen_random_uuid(), 'warm-home', 'Теплий дім (demo)', 'HEATING', 'UAH', TRUE),
       (gen_random_uuid(), 'home-net', 'Домашня мережа (demo)', 'INTERNET', 'UAH', TRUE),
       (gen_random_uuid(), 'fast-net', 'Швидкий канал (demo)', 'INTERNET', 'UAH', TRUE),
       (gen_random_uuid(), 'mobile-two', 'Мобільний Два (demo)', 'MOBILE', 'UAH', TRUE),
       (gen_random_uuid(), 'mobile-three', 'Мобільний Три (demo)', 'MOBILE', 'UAH', TRUE);

-- City, street and house, and now the flat: "Львів, вул. Зелена, 5, кв. 12".
ALTER TABLE payments ALTER COLUMN payer_address TYPE VARCHAR(330);
