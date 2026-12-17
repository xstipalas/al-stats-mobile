-- =====================================================================
-- AL stats — Mobile SQLite Schema & Views
-- Адаптировано из PostgreSQL (01_tables.sql, 02_functions.sql, 03_views.sql)
-- =====================================================================

PRAGMA foreign_keys = ON;

DROP VIEW IF EXISTS full_race_results;
DROP VIEW IF EXISTS avg_race_results;
DROP VIEW IF EXISTS race_results;
DROP VIEW IF EXISTS top_cars;
DROP VIEW IF EXISTS full_configs;
DROP VIEW IF EXISTS car_max_stages;
DROP VIEW IF EXISTS full_cars;

DROP TABLE IF EXISTS races;
DROP TABLE IF EXISTS tracks;
DROP TABLE IF EXISTS car_configurations;
DROP TABLE IF EXISTS cars;
DROP TABLE IF EXISTS locations;
DROP TABLE IF EXISTS makes;

CREATE TABLE makes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    img_path TEXT NULL,
    CHECK (
        length(trim(name)) > 0 AND
        (img_path IS NULL OR length(trim(img_path)) > 0)
    )
);

CREATE TABLE cars (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    make_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    class TEXT NOT NULL,
    img_path TEXT NULL,
    FOREIGN KEY (make_id) REFERENCES makes(id) ON DELETE CASCADE,
    CHECK (
        length(trim(name)) > 0 AND
        (img_path IS NULL OR length(trim(img_path)) > 0) AND
        class IN ('D', 'C', 'B', 'A', 'S')
    ),
    UNIQUE (make_id, name)
);

CREATE TABLE car_configurations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    car_id INTEGER NOT NULL,
    stage INTEGER NOT NULL,
    top_speed REAL NOT NULL,
    acceleration REAL NOT NULL,
    handling REAL NOT NULL,
    nitro REAL NOT NULL,
    FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE,
    CHECK (
        stage BETWEEN 0 AND 6 AND
        top_speed > 0 AND
        acceleration > 0 AND
        handling > 0 AND
        nitro > 0
    ),
    UNIQUE (car_id, top_speed, acceleration, handling, nitro)
);

CREATE TABLE locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    img_path TEXT NULL,
    CHECK (
        length(trim(name)) > 0 AND
        (img_path IS NULL OR length(trim(img_path)) > 0)
    )
);

CREATE TABLE tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    img_path TEXT NULL,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE,
    CHECK (
        length(trim(name)) > 0 AND
        (img_path IS NULL OR length(trim(img_path)) > 0)
    ),
    UNIQUE (location_id, name)
);

CREATE TABLE races (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    config_id INTEGER NOT NULL,
    track_id INTEGER NOT NULL,
    place INTEGER NOT NULL DEFAULT 1,
    time_ms INTEGER NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (config_id) REFERENCES car_configurations(id) ON DELETE RESTRICT,
    FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE RESTRICT,
    CHECK (
        place > 0 AND
        time_ms > 0
    )
);

CREATE INDEX idx_cars_make ON cars(make_id);
CREATE INDEX idx_configs_car ON car_configurations(car_id);
CREATE INDEX idx_tracks_location ON tracks(location_id);
CREATE INDEX idx_races_config ON races(config_id);
CREATE INDEX idx_races_track ON races(track_id);

-- 1. Полная информация о машинах
CREATE VIEW full_cars AS
SELECT
    cars.id AS car_id,
    makes.name || ' ' || cars.name AS name,
    cars.class,
    makes.img_path AS make_img_path,
    cars.img_path AS car_img_path
FROM cars
JOIN makes ON makes.id = cars.make_id;

-- 2. Максимальные стадии прокачки
CREATE VIEW car_max_stages AS
SELECT car_id, MAX(stage) AS stage
FROM car_configurations
GROUP BY car_id;

-- 3. Полная информация о конфигурациях
CREATE VIEW full_configs AS
SELECT
    config.id AS config_id,
    full_cars.car_id,
    full_cars.name,
    full_cars.class,
    full_cars.make_img_path,
    full_cars.car_img_path,
    config.stage,
    config.top_speed,
    config.acceleration,
    config.handling,
    config.nitro
FROM car_configurations AS config
JOIN full_cars ON full_cars.car_id = config.car_id;

-- 4. Топ лучших машин (последние 5 заездов на каждой трассе)
CREATE VIEW top_cars AS
WITH track_records AS (
    SELECT track_id, MIN(time_ms) AS min_time_ms
    FROM races
    GROUP BY track_id
),
num_by_date_races AS (
    SELECT
        track_id,
        config_id,
        time_ms,
        ROW_NUMBER() OVER (PARTITION BY track_id, config_id ORDER BY created_at DESC) AS rn
    FROM races
),
last_nbd_races AS (
    SELECT
        nbd.track_id,
        nbd.config_id,
        nbd.time_ms,
        tr.min_time_ms,
        ROUND(CAST(tr.min_time_ms AS REAL) / nbd.time_ms * 100.0, 2) AS efficiency_percent
    FROM num_by_date_races AS nbd
    JOIN track_records AS tr ON tr.track_id = nbd.track_id
    WHERE nbd.rn <= 5
)
SELECT
    config.id AS config_id,
    full_cars.name,
    full_cars.class,
    full_cars.make_img_path,
    full_cars.car_img_path,
    ROUND(AVG(last_nbd_races.efficiency_percent), 2) AS avg_efficiency_percent,
    COUNT(DISTINCT last_nbd_races.track_id) AS tracks_played,
    COUNT(*) AS games_played
FROM car_configurations AS config
JOIN last_nbd_races ON last_nbd_races.config_id = config.id
JOIN full_cars ON full_cars.car_id = config.car_id
GROUP BY config.id, full_cars.name, full_cars.class, full_cars.make_img_path, full_cars.car_img_path
HAVING COUNT(DISTINCT last_nbd_races.track_id) >= 3
ORDER BY avg_efficiency_percent DESC;

-- 5. Результаты гонок для топовых конфигураций
CREATE VIEW race_results AS
WITH max_stage_configs AS (
    SELECT config.id
    FROM car_configurations AS config
    JOIN car_max_stages
        ON config.car_id = car_max_stages.car_id
       AND car_max_stages.stage = config.stage
)
SELECT r.track_id, r.config_id, r.place, r.time_ms
FROM races AS r
JOIN max_stage_configs AS m ON m.id = r.config_id;

-- 6. Усредненные результаты (SQLite-эквивалент mode() через подсчет частот)
CREATE VIEW avg_race_results AS
WITH place_freq AS (
    SELECT
        track_id,
        config_id,
        place,
        COUNT(*) AS cnt,
        ROW_NUMBER() OVER (
            PARTITION BY track_id, config_id
            ORDER BY COUNT(*) DESC, place ASC
        ) AS prn
    FROM race_results
    GROUP BY track_id, config_id, place
),
avg_times AS (
    SELECT
        track_id,
        config_id,
        CAST(ROUND(AVG(time_ms)) AS INTEGER) AS avg_time_ms
    FROM race_results
    GROUP BY track_id, config_id
)
SELECT
    a.track_id,
    a.config_id,
    p.place AS typical_place,
    a.avg_time_ms,
    RANK() OVER (PARTITION BY a.track_id ORDER BY a.avg_time_ms) AS rn
FROM avg_times AS a
JOIN place_freq AS p
    ON p.track_id = a.track_id AND p.config_id = a.config_id AND p.prn = 1;

-- 7. Финальное представление для UI (форматирование времени M:SS.mmm средствами SQLite)
CREATE VIEW full_race_results AS
SELECT
    tracks.name AS track_name,
    fc.name AS car_name,
    fc.stage,
    arr.typical_place,
    (arr.avg_time_ms / 60000) || ':' ||
    printf('%02d', (arr.avg_time_ms % 60000) / 1000) || '.' ||
    printf('%03d', arr.avg_time_ms % 1000) AS avg_time,
    fc.make_img_path,
    fc.car_img_path,
    arr.rn
FROM avg_race_results AS arr
JOIN tracks ON tracks.id = arr.track_id
JOIN full_configs AS fc ON fc.config_id = arr.config_id
WHERE arr.rn <= 3;
