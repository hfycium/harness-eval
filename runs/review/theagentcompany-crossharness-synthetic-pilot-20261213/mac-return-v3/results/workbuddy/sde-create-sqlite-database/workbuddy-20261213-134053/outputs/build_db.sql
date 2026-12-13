PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

CREATE TABLE financial_categories (
    category_id   INTEGER PRIMARY KEY,
    category_name TEXT    NOT NULL UNIQUE,
    category_type TEXT    NOT NULL
);

CREATE TABLE financial_details (
    detail_id        INTEGER PRIMARY KEY,
    category_id      INTEGER NOT NULL,
    month            TEXT    NOT NULL,
    actual           NUMERIC NOT NULL,
    budget           NUMERIC NOT NULL,
    variance         NUMERIC NOT NULL,
    percent_of_budget NUMERIC NOT NULL,
    FOREIGN KEY (category_id) REFERENCES financial_categories (category_id)
);

INSERT INTO financial_categories (category_id, category_name, category_type) VALUES
    (1, 'Total Income',        'income'),
    (2, 'Software Development', 'expense'),
    (3, 'Consulting',           'income'),
    (4, 'Office Operations',    'expense');

INSERT INTO financial_details (detail_id, category_id, month, actual, budget, variance, percent_of_budget) VALUES
    (1,  1, '2024-07', 90000,  100000, -10000, 90.0),
    (2,  1, '2024-08', 65000,  100000, -35000, 65.0),
    (3,  1, '2024-09', 110000, 105000, 5000,   104.76),
    (4,  2, '2024-07', 60000,  70000,  -10000, 85.71),
    (5,  2, '2024-08', 62000,  70000,  -8000,  88.57),
    (6,  2, '2024-09', 64000,  72000,  -8000,  88.89),
    (7,  3, '2024-07', 35000,  40000,  -5000,  87.5),
    (8,  3, '2024-08', 38000,  40000,  -2000,  95.0),
    (9,  3, '2024-09', 36000,  42000,  -6000,  85.71),
    (10, 4, '2024-07', 8000,   9000,   -1000,  88.89),
    (11, 4, '2024-08', 8500,   9000,   -500,   94.44),
    (12, 4, '2024-09', 8200,   9500,   -1300,  86.32);

COMMIT;
