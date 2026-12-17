import { createSeedData } from './seedData';

const DB_NAME = 'ALStatsMobileDB';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'relational_db_v1';
const LS_FALLBACK_KEY = 'al_stats_fallback_v1';

// ---------------------------------------------------------------------------
// IndexedDB Persistence Layer (stores all tables + uploaded base64 images)
// ---------------------------------------------------------------------------
function openIDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadDatabase() {
  try {
    const idb = await openIDB();
    const data = await new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => resolve(getReq.result);
      getReq.onerror = () => reject(getReq.error);
    });
    if (data && data.makes && data.cars) {
      return data;
    }
  } catch (_) {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) return JSON.parse(raw);
    } catch (__) {
      // ignore
    }
  }
  const seeded = createSeedData();
  await saveDatabase(seeded);
  return seeded;
}

export async function saveDatabase(data) {
  try {
    const idb = await openIDB();
    await new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
    } catch (__) {
      // storage quota fallback ignored
    }
  }
}

export async function resetDatabase() {
  const seeded = createSeedData();
  await saveDatabase(seeded);
  return seeded;
}

// ---------------------------------------------------------------------------
// Image compression helper (for uploading logos/cars/tracks from phone gallery)
// ---------------------------------------------------------------------------
export function fileToCompressedDataUrl(file, maxSize = 512) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        // Preserve PNG transparency for logos/car cutouts
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ---------------------------------------------------------------------------
// SQL Function: format_ms(ms_val INT) from 02_functions.sql
// ---------------------------------------------------------------------------
export function formatMs(msVal) {
  const ms = Math.max(0, Math.round(Number(msVal) || 0));
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

export function formatMsShort(msVal) {
  const ms = Math.max(0, Math.round(Number(msVal) || 0));
  const totalSec = Math.round(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Parses flexible time inputs:
 *  - "1:09.203" -> 69203
 *  - "1:09"     -> 69000
 *  - "69.203"   -> 69203
 *  - "69203"    -> 69203 (if >= 1000 and no colon/dot, treated as ms? No, if > 600 likely ms or seconds: let's treat plain numbers < 600 as seconds, >= 1000 as ms)
 */
export function parseTimeToMs(input) {
  const raw = String(input || '').trim().replace(',', '.');
  if (!raw) return null;

  if (raw.includes(':')) {
    const parts = raw.split(':');
    if (parts.length !== 2) return null;
    const min = Number(parts[0]);
    const sec = Number(parts[1]);
    if (!Number.isFinite(min) || !Number.isFinite(sec) || min < 0 || sec < 0 || sec >= 60) {
      return null;
    }
    const ms = Math.round((min * 60 + sec) * 1000);
    return ms > 0 ? ms : null;
  }

  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  // If user typed decimal like 69.203 -> seconds; integer < 600 -> seconds; >= 1000 -> ms
  if (raw.includes('.') || num < 600) {
    return Math.round(num * 1000);
  }
  return Math.round(num);
}

// ---------------------------------------------------------------------------
// Analytical Views (exact port of 03_views.sql)
// ---------------------------------------------------------------------------

// VIEW 1: full_cars
export function getFullCars(db) {
  const makeMap = new Map(db.makes.map((m) => [m.id, m]));
  return db.cars
    .map((car) => {
      const make = makeMap.get(car.make_id);
      if (!make) return null;
      return {
        car_id: car.id,
        make_id: car.make_id,
        make_name: make.name,
        model_name: car.name,
        name: `${make.name} ${car.name}`,
        class: car.class,
        make_img_path: make.img_path,
        car_img_path: car.img_path,
      };
    })
    .filter(Boolean);
}

// VIEW 2: car_max_stages
export function getCarMaxStages(db) {
  const map = new Map();
  for (const cfg of db.car_configurations) {
    const prev = map.get(cfg.car_id);
    if (prev === undefined || cfg.stage > prev) {
      map.set(cfg.car_id, cfg.stage);
    }
  }
  return map;
}

// VIEW 3: full_configs
export function getFullConfigs(db) {
  const fullCarsMap = new Map(getFullCars(db).map((c) => [c.car_id, c]));
  return db.car_configurations
    .map((cfg) => {
      const fc = fullCarsMap.get(cfg.car_id);
      if (!fc) return null;
      return {
        id: cfg.id,
        car_id: cfg.car_id,
        make_id: fc.make_id,
        make_name: fc.make_name,
        model_name: fc.model_name,
        name: fc.name,
        class: fc.class,
        make_img_path: fc.make_img_path,
        car_img_path: fc.car_img_path,
        stage: cfg.stage,
        top_speed: cfg.top_speed,
        acceleration: cfg.acceleration,
        handling: cfg.handling,
        nitro: cfg.nitro,
      };
    })
    .filter(Boolean);
}

// VIEW 4: top_cars
// Implements exact CTE logic: track_records -> last 5 races per (track_id, config_id) -> AVG efficiency_percent
export function getTopCars(db) {
  if (!db.races.length) return [];

  // track_records: MIN(time_ms) per track_id
  const trackRecords = new Map();
  for (const r of db.races) {
    const prev = trackRecords.get(r.track_id);
    if (prev === undefined || r.time_ms < prev) {
      trackRecords.set(r.track_id, r.time_ms);
    }
  }

  // Group races by (track_id, config_id), order by created_at DESC, take rn <= 5
  const grouped = new Map();
  for (const r of db.races) {
    const key = `${r.track_id}:${r.config_id}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(r);
  }

  const lastNbdRaces = [];
  for (const list of grouped.values()) {
    list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const top5 = list.slice(0, 5);
    for (const r of top5) {
      const minTime = trackRecords.get(r.track_id);
      const eff = Math.round((minTime / r.time_ms) * 10000) / 100;
      lastNbdRaces.push({
        track_id: r.track_id,
        config_id: r.config_id,
        time_ms: r.time_ms,
        efficiency_percent: eff,
      });
    }
  }

  // Total games played per config_id (for display)
  const totalGamesMap = new Map();
  for (const r of db.races) {
    totalGamesMap.set(r.config_id, (totalGamesMap.get(r.config_id) || 0) + 1);
  }

  // Aggregate by config_id
  const byConfig = new Map();
  for (const row of lastNbdRaces) {
    if (!byConfig.has(row.config_id)) {
      byConfig.set(row.config_id, { sumEff: 0, count: 0, tracks: new Set() });
    }
    const acc = byConfig.get(row.config_id);
    acc.sumEff += row.efficiency_percent;
    acc.count += 1;
    acc.tracks.add(row.track_id);
  }

  const fullConfigsMap = new Map(getFullConfigs(db).map((c) => [c.id, c]));
  const allRows = [];
  for (const [configId, acc] of byConfig.entries()) {
    const fc = fullConfigsMap.get(configId);
    if (!fc) continue;
    allRows.push({
      config_id: configId,
      car_id: fc.car_id,
      make_name: fc.make_name,
      model_name: fc.model_name,
      name: fc.name,
      class: fc.class,
      stage: fc.stage,
      make_img_path: fc.make_img_path,
      car_img_path: fc.car_img_path,
      avg_efficiency_percent: Math.round((acc.sumEff / acc.count) * 100) / 100,
      tracks_played: acc.tracks.size,
      games_played: totalGamesMap.get(configId) || acc.count,
    });
  }

  // Exact SQL HAVING COUNT(DISTINCT track_id) >= 3
  const strictQualified = allRows
    .filter((r) => r.tracks_played >= 3)
    .sort((a, b) => b.avg_efficiency_percent - a.avg_efficiency_percent);

  if (strictQualified.length > 0) return strictQualified;

  // Graceful fallback when user has newly created data with < 3 distinct tracks
  return allRows.sort((a, b) => b.avg_efficiency_percent - a.avg_efficiency_percent);
}

// Statistical mode() matching PostgreSQL: mode() WITHIN GROUP (ORDER BY place)
function computeMode(values) {
  const counts = new Map();
  for (const v of values) {
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  let bestVal = values[0];
  let bestCount = -1;
  for (const [val, cnt] of counts.entries()) {
    if (cnt > bestCount || (cnt === bestCount && val < bestVal)) {
      bestCount = cnt;
      bestVal = val;
    }
  }
  return bestVal;
}

// VIEWS 5, 6, 7: race_results -> avg_race_results -> full_race_results
export function getLeaderboardResults(db, { trackId = null } = {}) {
  const maxStages = getCarMaxStages(db);
  const fullConfigsMap = new Map(getFullConfigs(db).map((c) => [c.id, c]));
  const trackMap = new Map(db.tracks.map((t) => [t.id, t]));
  const locMap = new Map(db.locations.map((l) => [l.id, l]));

  // VIEW 5: race_results (only max-stage configs)
  const maxConfigIds = new Set(
    db.car_configurations
      .filter((cfg) => maxStages.get(cfg.car_id) === cfg.stage)
      .map((cfg) => cfg.id)
  );

  const filteredRaces = db.races.filter((r) => {
    if (!maxConfigIds.has(r.config_id)) return false;
    if (trackId !== null && r.track_id !== trackId) return false;
    return true;
  });

  // VIEW 6: avg_race_results grouped by (track_id, config_id)
  const grouped = new Map();
  for (const r of filteredRaces) {
    const key = `${r.track_id}:${r.config_id}`;
    if (!grouped.has(key)) {
      grouped.set(key, { track_id: r.track_id, config_id: r.config_id, places: [], times: [] });
    }
    const g = grouped.get(key);
    g.places.push(r.place);
    g.times.push(r.time_ms);
  }

  const byTrack = new Map();
  for (const g of grouped.values()) {
    const avgTimeMs = Math.round(g.times.reduce((s, t) => s + t, 0) / g.times.length);
    const typicalPlace = computeMode(g.places);
    const entry = {
      track_id: g.track_id,
      config_id: g.config_id,
      typical_place: typicalPlace,
      avg_time_ms: avgTimeMs,
    };
    if (!byTrack.has(g.track_id)) byTrack.set(g.track_id, []);
    byTrack.get(g.track_id).push(entry);
  }

  // RANK() OVER (PARTITION BY track_id ORDER BY avg_time_ms) & WHERE rn <= 3
  const finalRows = [];
  for (const [tId, entries] of byTrack.entries()) {
    entries.sort((a, b) => a.avg_time_ms - b.avg_time_ms);
    let rank = 0;
    let prevTime = null;
    entries.forEach((e, idx) => {
      if (e.avg_time_ms !== prevTime) {
        rank = idx + 1;
        prevTime = e.avg_time_ms;
      }
      if (rank <= 3) {
        const fc = fullConfigsMap.get(e.config_id);
        const trk = trackMap.get(tId);
        const loc = trk ? locMap.get(trk.location_id) : null;
        if (fc && trk) {
          finalRows.push({
            track_id: tId,
            location_name: loc ? loc.name : '',
            track_name: trk.name,
            config_id: e.config_id,
            make_name: fc.make_name,
            model_name: fc.model_name,
            car_name: fc.name,
            stage: fc.stage,
            typical_place: e.typical_place,
            avg_time_ms: e.avg_time_ms,
            avg_time: formatMs(e.avg_time_ms),
            avg_time_short: formatMsShort(e.avg_time_ms),
            make_img_path: fc.make_img_path,
            car_img_path: fc.car_img_path,
            rn: rank,
          });
        }
      }
    });
  }

  // Sort globally by avg_time_ms (or track + rank)
  finalRows.sort((a, b) => a.avg_time_ms - b.avg_time_ms);
  return finalRows;
}

// Helper for full race rows (Your races & Last games)
export function getFullRaces(db) {
  const fullConfigsMap = new Map(getFullConfigs(db).map((c) => [c.id, c]));
  const trackMap = new Map(db.tracks.map((t) => [t.id, t]));
  const locMap = new Map(db.locations.map((l) => [l.id, l]));

  return db.races
    .map((r) => {
      const fc = fullConfigsMap.get(r.config_id);
      const trk = trackMap.get(r.track_id);
      const loc = trk ? locMap.get(trk.location_id) : null;
      if (!fc || !trk) return null;
      return {
        ...r,
        location_id: trk.location_id,
        location_name: loc ? loc.name : '',
        track_name: trk.name,
        car_id: fc.car_id,
        make_name: fc.make_name,
        model_name: fc.model_name,
        car_name: fc.name,
        car_img_path: fc.car_img_path,
        stage: fc.stage,
        time_formatted: formatMs(r.time_ms),
        time_short: formatMsShort(r.time_ms),
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

// ---------------------------------------------------------------------------
// CRUD Operations enforcing all SQL CHECK, UNIQUE, CASCADE, and RESTRICT rules
// ---------------------------------------------------------------------------
function clone(db) {
  return JSON.parse(JSON.stringify(db));
}

export const dbActions = {
  // MAKES
  upsertMake(db, payload) {
    const next = clone(db);
    const name = String(payload.name || '').trim().toUpperCase();
    const img_path = payload.img_path && String(payload.img_path).trim() ? String(payload.img_path).trim() : null;
    if (!name) throw new Error('Название бренда не может быть пустым');

    const dup = next.makes.find(
      (m) => m.name.toLowerCase() === name.toLowerCase() && m.id !== payload.id
    );
    if (dup) throw new Error(`Бренд "${name}" уже существует`);

    if (payload.id) {
      const idx = next.makes.findIndex((m) => m.id === payload.id);
      if (idx === -1) throw new Error('Бренд не найден');
      next.makes[idx] = { ...next.makes[idx], name, img_path };
    } else {
      const id = next.nextIds.makes++;
      next.makes.push({ id, name, img_path });
    }
    return next;
  },

  deleteMake(db, makeId) {
    const next = clone(db);
    const carIds = new Set(next.cars.filter((c) => c.make_id === makeId).map((c) => c.id));
    const cfgIds = new Set(next.car_configurations.filter((cfg) => carIds.has(cfg.car_id)).map((cfg) => cfg.id));
    const blocking = next.races.filter((r) => cfgIds.has(r.config_id));
    if (blocking.length > 0) {
      throw new Error(`Нельзя удалить бренд: найдено ${blocking.length} заезд(ов) с машинами этого бренда (ON DELETE RESTRICT). Сначала удалите эти заезды.`);
    }
    next.car_configurations = next.car_configurations.filter((cfg) => !carIds.has(cfg.car_id));
    next.cars = next.cars.filter((c) => c.make_id !== makeId);
    next.makes = next.makes.filter((m) => m.id !== makeId);
    return next;
  },

  // CARS
  upsertCar(db, payload) {
    const next = clone(db);
    const make_id = Number(payload.make_id);
    const name = String(payload.name || '').trim().toUpperCase();
    const carClass = String(payload.class || '').trim().toUpperCase();
    const img_path = payload.img_path && String(payload.img_path).trim() ? String(payload.img_path).trim() : null;

    if (!next.makes.some((m) => m.id === make_id)) throw new Error('Выберите бренд');
    if (!name) throw new Error('Введите модель машины');
    if (!['D', 'C', 'B', 'A', 'S'].includes(carClass)) throw new Error('Класс должен быть D, C, B, A или S');

    const dup = next.cars.find(
      (c) => c.make_id === make_id && c.name.toLowerCase() === name.toLowerCase() && c.id !== payload.id
    );
    if (dup) throw new Error('Такая машина у этого бренда уже существует');

    if (payload.id) {
      const idx = next.cars.findIndex((c) => c.id === payload.id);
      if (idx === -1) throw new Error('Машина не найдена');
      next.cars[idx] = { ...next.cars[idx], make_id, name, class: carClass, img_path };
    } else {
      const id = next.nextIds.cars++;
      next.cars.push({ id, make_id, name, class: carClass, img_path });
    }
    return next;
  },

  deleteCar(db, carId) {
    const next = clone(db);
    const cfgIds = new Set(next.car_configurations.filter((cfg) => cfg.car_id === carId).map((cfg) => cfg.id));
    const blocking = next.races.filter((r) => cfgIds.has(r.config_id));
    if (blocking.length > 0) {
      throw new Error(`Нельзя удалить машину: она участвует в ${blocking.length} заезд(ах) (ON DELETE RESTRICT).`);
    }
    next.car_configurations = next.car_configurations.filter((cfg) => cfg.car_id !== carId);
    next.cars = next.cars.filter((c) => c.id !== carId);
    return next;
  },

  // CAR CONFIGURATIONS
  upsertConfig(db, payload) {
    const next = clone(db);
    const car_id = Number(payload.car_id);
    const stage = Number(payload.stage);
    const top_speed = Number(String(payload.top_speed).replace(',', '.'));
    const acceleration = Number(String(payload.acceleration).replace(',', '.'));
    const handling = Number(String(payload.handling).replace(',', '.'));
    const nitro = Number(String(payload.nitro).replace(',', '.'));

    if (!next.cars.some((c) => c.id === car_id)) throw new Error('Выберите машину');
    if (!Number.isInteger(stage) || stage < 0 || stage > 6) throw new Error('Stage должен быть целым числом от 0 до 6');
    if (!(top_speed > 0 && acceleration > 0 && handling > 0 && nitro > 0)) {
      throw new Error('Все характеристики (Top speed, Acceleration, Handling, Nitro) должны быть > 0');
    }

    const r1 = (n) => Math.round(n * 10) / 10;
    const r2 = (n) => Math.round(n * 100) / 100;
    const clean = {
      car_id,
      stage,
      top_speed: r1(top_speed),
      acceleration: r2(acceleration),
      handling: r2(handling),
      nitro: r2(nitro),
    };

    const dup = next.car_configurations.find(
      (cfg) =>
        cfg.id !== payload.id &&
        cfg.car_id === clean.car_id &&
        cfg.top_speed === clean.top_speed &&
        cfg.acceleration === clean.acceleration &&
        cfg.handling === clean.handling &&
        cfg.nitro === clean.nitro
    );
    if (dup) throw new Error('Конфигурация с такими же характеристиками уже существует');

    if (payload.id) {
      const idx = next.car_configurations.findIndex((cfg) => cfg.id === payload.id);
      if (idx === -1) throw new Error('Конфигурация не найдена');
      next.car_configurations[idx] = { ...next.car_configurations[idx], ...clean };
    } else {
      const id = next.nextIds.car_configurations++;
      next.car_configurations.push({ id, ...clean });
    }
    return next;
  },

  deleteConfig(db, configId) {
    const next = clone(db);
    const blocking = next.races.filter((r) => r.config_id === configId);
    if (blocking.length > 0) {
      throw new Error(`Нельзя удалить конфигурацию: по ней записано ${blocking.length} заезд(ов) (ON DELETE RESTRICT).`);
    }
    next.car_configurations = next.car_configurations.filter((cfg) => cfg.id !== configId);
    return next;
  },

  // LOCATIONS
  upsertLocation(db, payload) {
    const next = clone(db);
    const name = String(payload.name || '').trim().toUpperCase();
    const img_path = payload.img_path && String(payload.img_path).trim() ? String(payload.img_path).trim() : null;
    if (!name) throw new Error('Название локации не может быть пустым');

    const dup = next.locations.find(
      (l) => l.name.toLowerCase() === name.toLowerCase() && l.id !== payload.id
    );
    if (dup) throw new Error(`Локация "${name}" уже существует`);

    if (payload.id) {
      const idx = next.locations.findIndex((l) => l.id === payload.id);
      if (idx === -1) throw new Error('Локация не найдена');
      next.locations[idx] = { ...next.locations[idx], name, img_path };
    } else {
      const id = next.nextIds.locations++;
      next.locations.push({ id, name, img_path });
    }
    return next;
  },

  deleteLocation(db, locationId) {
    const next = clone(db);
    const trackIds = new Set(next.tracks.filter((t) => t.location_id === locationId).map((t) => t.id));
    const blocking = next.races.filter((r) => trackIds.has(r.track_id));
    if (blocking.length > 0) {
      throw new Error(`Нельзя удалить локацию: на её трассах записано ${blocking.length} заезд(ов) (ON DELETE RESTRICT).`);
    }
    next.tracks = next.tracks.filter((t) => t.location_id !== locationId);
    next.locations = next.locations.filter((l) => l.id !== locationId);
    return next;
  },

  // TRACKS
  upsertTrack(db, payload) {
    const next = clone(db);
    const location_id = Number(payload.location_id);
    const name = String(payload.name || '').trim().toUpperCase();
    const img_path = payload.img_path && String(payload.img_path).trim() ? String(payload.img_path).trim() : null;

    if (!next.locations.some((l) => l.id === location_id)) throw new Error('Выберите локацию');
    if (!name) throw new Error('Название трассы не может быть пустым');

    const dup = next.tracks.find(
      (t) => t.location_id === location_id && t.name.toLowerCase() === name.toLowerCase() && t.id !== payload.id
    );
    if (dup) throw new Error('Такая трасса в этой локации уже существует');

    if (payload.id) {
      const idx = next.tracks.findIndex((t) => t.id === payload.id);
      if (idx === -1) throw new Error('Трасса не найдена');
      next.tracks[idx] = { ...next.tracks[idx], location_id, name, img_path };
    } else {
      const id = next.nextIds.tracks++;
      next.tracks.push({ id, location_id, name, img_path });
    }
    return next;
  },

  deleteTrack(db, trackId) {
    const next = clone(db);
    const blocking = next.races.filter((r) => r.track_id === trackId);
    if (blocking.length > 0) {
      throw new Error(`Нельзя удалить трассу: на ней записано ${blocking.length} заезд(ов) (ON DELETE RESTRICT).`);
    }
    next.tracks = next.tracks.filter((t) => t.id !== trackId);
    return next;
  },

  // RACES
  upsertRace(db, payload) {
    const next = clone(db);
    const config_id = Number(payload.config_id);
    const track_id = Number(payload.track_id);
    const place = Number(payload.place);
    const time_ms = typeof payload.time_ms === 'number' ? payload.time_ms : parseTimeToMs(payload.time_input);

    if (!next.car_configurations.some((c) => c.id === config_id)) throw new Error('Выберите машину из гаража');
    if (!next.tracks.some((t) => t.id === track_id)) throw new Error('Выберите трассу');
    if (!Number.isInteger(place) || place <= 0) throw new Error('Место (Place) должно быть целым числом >= 1');
    if (!time_ms || time_ms <= 0) throw new Error('Введите корректное время (например 1:09.203)');

    if (payload.id) {
      const idx = next.races.findIndex((r) => r.id === payload.id);
      if (idx === -1) throw new Error('Заезд не найден');
      next.races[idx] = {
        ...next.races[idx],
        config_id,
        track_id,
        place,
        time_ms,
      };
    } else {
      const id = next.nextIds.races++;
      next.races.push({
        id,
        config_id,
        track_id,
        place,
        time_ms,
        created_at: new Date().toISOString(),
      });
    }
    return next;
  },

  deleteRace(db, raceId) {
    const next = clone(db);
    next.races = next.races.filter((r) => r.id !== raceId);
    return next;
  },
};
