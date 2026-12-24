-- The client types the company from their own bill and the bank remembers it, so the invented examples are not offered
-- any more. They are switched off and not deleted: old payments and receipts still show who was paid.
-- Mobile operators stay: there are few of them, and a list is the easiest way to choose one.
UPDATE providers SET active = FALSE WHERE NOT named_by_client AND category <> 'MOBILE';
