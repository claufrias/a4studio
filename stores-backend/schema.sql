CREATE TABLE IF NOT EXISTS stores (
  store_number TEXT PRIMARY KEY NOT NULL
    CHECK (length(store_number) BETWEEN 1 AND 5 AND store_number NOT GLOB '*[^0-9]*' AND substr(store_number,1,1) != '0'),
  first_registered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
