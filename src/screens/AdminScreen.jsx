import React, { useMemo, useRef, useState } from 'react';
import {
  dbActions,
  fileToCompressedDataUrl,
  getFullCars,
  getFullConfigs,
  getFullRaces,
  resetDatabase,
} from '../db/database';
import {
  CirclePlusIcon,
  CloseXIcon,
  EditBoxIcon,
  MinusBarIcon,
  UploadTrayIcon,
} from '../components/Icons';

const ADMIN_TABS = [
  { id: 'makes', label: 'MAKES' },
  { id: 'cars', label: 'CARS' },
  { id: 'configs', label: 'CONFIGS' },
  { id: 'locations', label: 'LOCATIONS' },
  { id: 'tracks', label: 'TRACKS' },
  { id: 'races', label: 'RACES' },
  { id: 'backup', label: 'DB' },
];

export default function AdminScreen({ db, onUpdateDb, onToast }) {
  const [activeTab, setActiveTab] = useState('makes');
  const [selectedId, setSelectedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState({});
  const [formError, setFormError] = useState('');

  const imageInputRef = useRef(null);
  const backupInputRef = useRef(null);

  const fullCars = useMemo(() => getFullCars(db), [db]);
  const fullConfigs = useMemo(() => getFullConfigs(db), [db]);
  const fullRaces = useMemo(() => getFullRaces(db), [db]);
  const locMap = useMemo(() => new Map(db.locations.map((l) => [l.id, l.name])), [db.locations]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSelectedId(null);
    setModalOpen(false);
  };

  const toggleSelect = (id) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const openModal = (item = null) => {
    setFormError('');
    if (activeTab === 'makes') {
      setFormState(item ? { ...item } : { name: '', img_path: '' });
    } else if (activeTab === 'cars') {
      setFormState(
        item
          ? {
              id: item.car_id,
              make_id: String(item.make_id),
              name: item.model_name,
              class: item.class,
              img_path: item.car_img_path || '',
            }
          : {
              make_id: db.makes[0] ? String(db.makes[0].id) : '',
              name: '',
              class: 'D',
              img_path: '',
            }
      );
    } else if (activeTab === 'configs') {
      setFormState(
        item
          ? {
              id: item.id,
              car_id: String(item.car_id),
              stage: String(item.stage),
              top_speed: String(item.top_speed),
              acceleration: String(item.acceleration),
              handling: String(item.handling),
              nitro: String(item.nitro),
            }
          : {
              car_id: db.cars[0] ? String(db.cars[0].id) : '',
              stage: '1',
              top_speed: '',
              acceleration: '',
              handling: '',
              nitro: '',
            }
      );
    } else if (activeTab === 'locations') {
      setFormState(item ? { ...item } : { name: '', img_path: '' });
    } else if (activeTab === 'tracks') {
      setFormState(
        item
          ? {
              id: item.id,
              location_id: String(item.location_id),
              name: item.name,
              img_path: item.img_path || '',
            }
          : {
              location_id: db.locations[0] ? String(db.locations[0].id) : '',
              name: '',
              img_path: '',
            }
      );
    } else if (activeTab === 'races') {
      setFormState(
        item
          ? {
              id: item.id,
              config_id: String(item.config_id),
              track_id: String(item.track_id),
              place: String(item.place),
              time_input: item.time_formatted,
            }
          : {
              config_id: db.car_configurations[0] ? String(db.car_configurations[0].id) : '',
              track_id: db.tracks[0] ? String(db.tracks[0].id) : '',
              place: '1',
              time_input: '',
            }
      );
    }
    setModalOpen(true);
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 512);
      setFormState((prev) => ({ ...prev, img_path: dataUrl }));
    } catch (err) {
      setFormError('Не удалось загрузить изображение');
    }
    e.target.value = '';
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');
    try {
      let next = db;
      if (activeTab === 'makes') next = dbActions.upsertMake(db, formState);
      else if (activeTab === 'cars') next = dbActions.upsertCar(db, formState);
      else if (activeTab === 'configs') next = dbActions.upsertConfig(db, formState);
      else if (activeTab === 'locations') next = dbActions.upsertLocation(db, formState);
      else if (activeTab === 'tracks') next = dbActions.upsertTrack(db, formState);
      else if (activeTab === 'races') next = dbActions.upsertRace(db, formState);

      onUpdateDb(next);
      setModalOpen(false);
      setSelectedId(null);
      onToast(formState.id ? 'Запись обновлена' : 'Запись добавлена');
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDelete = (id) => {
    try {
      let next = db;
      if (activeTab === 'makes') next = dbActions.deleteMake(db, id);
      else if (activeTab === 'cars') next = dbActions.deleteCar(db, id);
      else if (activeTab === 'configs') next = dbActions.deleteConfig(db, id);
      else if (activeTab === 'locations') next = dbActions.deleteLocation(db, id);
      else if (activeTab === 'tracks') next = dbActions.deleteTrack(db, id);
      else if (activeTab === 'races') next = dbActions.deleteRace(db, id);

      onUpdateDb(next);
      setSelectedId(null);
      onToast('Запись удалена');
    } catch (err) {
      onToast(err.message);
    }
  };

  // Backup / Restore handlers
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al-stats-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Бэкап базы выгружен в JSON');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.makes || !parsed.cars || !parsed.locations || !parsed.tracks) {
          throw new Error('Неверный формат файла бэкапа');
        }
        onUpdateDb(parsed);
        onToast('База успешно восстановлена!');
      } catch (err) {
        onToast(err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Сбросить всю базу к исходным демо-данным?')) return;
    const fresh = await resetDatabase();
    onUpdateDb(fresh);
    onToast('База сброшена к демо-данным');
  };

  const renderTileCard = ({ id, title, subtitle, img, onEditClick }) => {
    const isSelected = selectedId === id;
    return (
      <div
        key={id}
        className={`admin-tile ${isSelected ? 'selected' : ''}`}
        onClick={() => toggleSelect(id)}
      >
        {isSelected && (
          <>
            <button
              type="button"
              className="admin-tile-corner-edit"
              aria-label="Edit"
              onClick={(e) => {
                e.stopPropagation();
                onEditClick();
              }}
            >
              <EditBoxIcon size={24} />
            </button>
            <button
              type="button"
              className="admin-tile-corner-del"
              aria-label="Delete"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(id);
              }}
            >
              <MinusBarIcon size={26} />
            </button>
          </>
        )}

        {img ? <img src={img} alt={title} className="admin-tile-img" /> : null}
        <div className="admin-tile-name">{title}</div>
        {subtitle && <div className="admin-tile-sub">{subtitle}</div>}
      </div>
    );
  };

  const supportsImage = ['makes', 'cars', 'locations', 'tracks'].includes(activeTab);

  return (
    <div className="admin-screen bg-admin-stripes">
      {/* All 6 DB Tables + Backup Switcher */}
      <div className="admin-tabs-bar">
        {ADMIN_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`admin-tab-btn ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => switchTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="admin-grid-wrap">
        {/* 1. MAKES (Exact Mobile / Mobile-2 / Mobile-3 Grid) */}
        {activeTab === 'makes' && (
          <div className="admin-tile-grid">
            <div className="admin-tile" onClick={() => openModal(null)}>
              <CirclePlusIcon size={76} />
            </div>
            {db.makes.map((m) =>
              renderTileCard({
                id: m.id,
                title: m.name,
                img: m.img_path,
                onEditClick: () => openModal(m),
              })
            )}
          </div>
        )}

        {/* 2. CARS */}
        {activeTab === 'cars' && (
          <div className="admin-tile-grid">
            <div className="admin-tile" onClick={() => openModal(null)}>
              <CirclePlusIcon size={76} />
            </div>
            {fullCars.map((c) =>
              renderTileCard({
                id: c.car_id,
                title: c.model_name,
                subtitle: `${c.make_name} · CLASS ${c.class}`,
                img: c.car_img_path,
                onEditClick: () => openModal(c),
              })
            )}
          </div>
        )}

        {/* 3. LOCATIONS */}
        {activeTab === 'locations' && (
          <div className="admin-tile-grid">
            <div className="admin-tile" onClick={() => openModal(null)}>
              <CirclePlusIcon size={76} />
            </div>
            {db.locations.map((l) =>
              renderTileCard({
                id: l.id,
                title: l.name,
                img: l.img_path,
                onEditClick: () => openModal(l),
              })
            )}
          </div>
        )}

        {/* 4. TRACKS */}
        {activeTab === 'tracks' && (
          <div className="admin-tile-grid">
            <div className="admin-tile" onClick={() => openModal(null)}>
              <CirclePlusIcon size={76} />
            </div>
            {db.tracks.map((t) =>
              renderTileCard({
                id: t.id,
                title: t.name,
                subtitle: locMap.get(t.location_id) || '',
                img: t.img_path,
                onEditClick: () => openModal(t),
              })
            )}
          </div>
        )}

        {/* 5. CAR CONFIGURATIONS */}
        {activeTab === 'configs' && (
          <div className="admin-list-stack">
            <button
              type="button"
              className="admin-list-add-bar"
              onClick={() => openModal(null)}
            >
              <CirclePlusIcon size={34} />
              <span>ADD CONFIGURATION</span>
            </button>

            {fullConfigs.map((cfg) => {
              const isSelected = selectedId === cfg.id;
              return (
                <div
                  key={cfg.id}
                  className={`admin-list-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleSelect(cfg.id)}
                >
                  {isSelected && (
                    <>
                      <button
                        type="button"
                        className="admin-tile-corner-edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal(cfg);
                        }}
                      >
                        <EditBoxIcon size={24} />
                      </button>
                      <button
                        type="button"
                        className="admin-tile-corner-del"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(cfg.id);
                        }}
                      >
                        <MinusBarIcon size={26} />
                      </button>
                    </>
                  )}
                  <div className="admin-tile-name" style={{ textAlign: 'left' }}>
                    {cfg.name} · CLASS {cfg.class} · STAGE {cfg.stage}
                  </div>
                  <div className="admin-tile-sub" style={{ textAlign: 'left', marginTop: 6 }}>
                    T: {cfg.top_speed} · A: {cfg.acceleration} · H: {cfg.handling} · N: {cfg.nitro}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 6. RACES */}
        {activeTab === 'races' && (
          <div className="admin-list-stack">
            <button
              type="button"
              className="admin-list-add-bar"
              onClick={() => openModal(null)}
            >
              <CirclePlusIcon size={34} />
              <span>ADD RACE</span>
            </button>

            {fullRaces.map((r) => {
              const isSelected = selectedId === r.id;
              return (
                <div
                  key={r.id}
                  className={`admin-list-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleSelect(r.id)}
                >
                  {isSelected && (
                    <>
                      <button
                        type="button"
                        className="admin-tile-corner-edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal(r);
                        }}
                      >
                        <EditBoxIcon size={24} />
                      </button>
                      <button
                        type="button"
                        className="admin-tile-corner-del"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(r.id);
                        }}
                      >
                        <MinusBarIcon size={26} />
                      </button>
                    </>
                  )}
                  <div className="admin-tile-name" style={{ textAlign: 'left' }}>
                    #{r.place} · {r.car_name} — {r.time_formatted}
                  </div>
                  <div className="admin-tile-sub" style={{ textAlign: 'left', marginTop: 6 }}>
                    {r.location_name} / {r.track_name} (Stage {r.stage})
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 7. DB STORAGE / BACKUP */}
        {activeTab === 'backup' && (
          <div className="db-tools-card">
            <div className="admin-tile-name" style={{ textAlign: 'left' }}>
              LOCAL PHONE DATABASE
            </div>
            <div className="db-counts-grid">
              <div className="db-count-pill"><span>makes</span><span>{db.makes.length}</span></div>
              <div className="db-count-pill"><span>cars</span><span>{db.cars.length}</span></div>
              <div className="db-count-pill"><span>car_configs</span><span>{db.car_configurations.length}</span></div>
              <div className="db-count-pill"><span>locations</span><span>{db.locations.length}</span></div>
              <div className="db-count-pill"><span>tracks</span><span>{db.tracks.length}</span></div>
              <div className="db-count-pill"><span>races</span><span>{db.races.length}</span></div>
            </div>

            <button type="button" className="db-action-btn" onClick={handleExportJson}>
              EXPORT BACKUP (.JSON)
            </button>

            <button
              type="button"
              className="db-action-btn"
              onClick={() => backupInputRef.current?.click()}
            >
              IMPORT BACKUP (.JSON)
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportJson}
            />

            <button type="button" className="db-action-btn danger" onClick={handleResetDemo}>
              RESET TO DEMO DATA
            </button>
          </div>
        )}
      </div>

      {/* Admin Add / Edit Modal (Exact Mobile-1 Upload Box Style!) */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div
            className="modal-card admin-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              aria-label="Close"
              onClick={() => setModalOpen(false)}
            >
              <CloseXIcon size={24} />
            </button>

            <form className="form-grid" onSubmit={handleSave}>
              {/* Dashed Upload Box from Mobile-1 */}
              {supportsImage && (
                <>
                  <div
                    className="upload-box"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    {formState.img_path ? (
                      <>
                        <img
                          src={formState.img_path}
                          alt="Preview"
                          className="upload-box-preview"
                        />
                        <span className="upload-box-caption">TAP TO CHANGE</span>
                      </>
                    ) : (
                      <UploadTrayIcon size={76} />
                    )}
                  </div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleImagePick}
                  />
                </>
              )}

              {/* MAKES fields (exact Mobile-1: single white input) */}
              {activeTab === 'makes' && (
                <input
                  type="text"
                  className="form-input admin-single-input"
                  placeholder="Brand name (e.g. FERRARI)"
                  value={formState.name || ''}
                  onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              )}

              {/* LOCATIONS fields */}
              {activeTab === 'locations' && (
                <input
                  type="text"
                  className="form-input admin-single-input"
                  placeholder="Location name (e.g. ROME)"
                  value={formState.name || ''}
                  onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              )}

              {/* CARS fields */}
              {activeTab === 'cars' && (
                <>
                  <div className="form-row">
                    <label className="form-label">Make</label>
                    <select
                      className="form-select"
                      value={formState.make_id || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, make_id: e.target.value }))}
                    >
                      {db.makes.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <label className="form-label">Model</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Model name"
                      value={formState.name || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-row">
                    <label className="form-label">Class</label>
                    <select
                      className="form-select"
                      value={formState.class || 'D'}
                      onChange={(e) => setFormState((p) => ({ ...p, class: e.target.value }))}
                    >
                      {['D', 'C', 'B', 'A', 'S'].map((cl) => (
                        <option key={cl} value={cl}>{cl}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* TRACKS fields */}
              {activeTab === 'tracks' && (
                <>
                  <div className="form-row">
                    <label className="form-label">Location</label>
                    <select
                      className="form-select"
                      value={formState.location_id || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, location_id: e.target.value }))}
                    >
                      {db.locations.map((l) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <label className="form-label">Track</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Track name"
                      value={formState.name || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                </>
              )}

              {/* CONFIGS fields */}
              {activeTab === 'configs' && (
                <>
                  <h2 className="modal-title" style={{ marginBottom: 12 }}>
                    {formState.id ? 'Edit config' : 'New config'}
                  </h2>
                  <div className="form-row">
                    <label className="form-label">Car</label>
                    <select
                      className="form-select"
                      value={formState.car_id || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, car_id: e.target.value }))}
                    >
                      {fullCars.map((c) => (
                        <option key={c.car_id} value={c.car_id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row narrow-input">
                    <label className="form-label">Stage</label>
                    <input type="number" min="0" max="6" className="form-input" value={formState.stage || ''} onChange={(e) => setFormState((p) => ({ ...p, stage: e.target.value }))} required />
                  </div>
                  <div className="form-row narrow-input">
                    <label className="form-label">Top speed</label>
                    <input type="number" step="0.1" className="form-input" value={formState.top_speed || ''} onChange={(e) => setFormState((p) => ({ ...p, top_speed: e.target.value }))} required />
                  </div>
                  <div className="form-row narrow-input">
                    <label className="form-label">Acceleration</label>
                    <input type="number" step="0.01" className="form-input" value={formState.acceleration || ''} onChange={(e) => setFormState((p) => ({ ...p, acceleration: e.target.value }))} required />
                  </div>
                  <div className="form-row narrow-input">
                    <label className="form-label">Handling</label>
                    <input type="number" step="0.01" className="form-input" value={formState.handling || ''} onChange={(e) => setFormState((p) => ({ ...p, handling: e.target.value }))} required />
                  </div>
                  <div className="form-row narrow-input">
                    <label className="form-label">Nitro</label>
                    <input type="number" step="0.01" className="form-input" value={formState.nitro || ''} onChange={(e) => setFormState((p) => ({ ...p, nitro: e.target.value }))} required />
                  </div>
                </>
              )}

              {/* RACES fields */}
              {activeTab === 'races' && (
                <>
                  <h2 className="modal-title" style={{ marginBottom: 12 }}>
                    {formState.id ? 'Edit race' : 'New race'}
                  </h2>
                  <div className="form-row">
                    <label className="form-label">Car</label>
                    <select
                      className="form-select"
                      value={formState.config_id || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, config_id: e.target.value }))}
                    >
                      {fullConfigs.map((c) => (
                        <option key={c.id} value={c.id}>{c.name} (St.{c.stage})</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <label className="form-label">Track</label>
                    <select
                      className="form-select"
                      value={formState.track_id || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, track_id: e.target.value }))}
                    >
                      {db.tracks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {locMap.get(t.location_id)} — {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row-inline">
                    <label className="form-label">Time</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="1:09.203"
                      value={formState.time_input || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, time_input: e.target.value }))}
                      required
                    />
                    <label className="form-label">Place</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      value={formState.place || ''}
                      onChange={(e) => setFormState((p) => ({ ...p, place: e.target.value }))}
                      required
                    />
                  </div>
                </>
              )}

              {formError && <div className="form-error">{formError}</div>}

              <button type="submit" className="confirm-btn">
                CONFIRM
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
