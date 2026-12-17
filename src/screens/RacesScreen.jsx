import React, { useMemo, useState } from 'react';
import { getFullRaces, getFullConfigs, dbActions } from '../db/database';
import SwipeableRow from '../components/SwipeableRow';
import { CirclePlusIcon, CloseXIcon, FallbackCarSvg } from '../components/Icons';

export default function RacesScreen({ db, onUpdateDb, onToast }) {
  const races = useMemo(() => getFullRaces(db), [db]);
  const configs = useMemo(() => getFullConfigs(db), [db]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [locationId, setLocationId] = useState('');
  const [trackId, setTrackId] = useState('');
  const [configId, setConfigId] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [place, setPlace] = useState('1');
  const [formError, setFormError] = useState('');

  const availableTracks = useMemo(() => {
    if (!locationId) return [];
    return db.tracks.filter((t) => t.location_id === Number(locationId));
  }, [db.tracks, locationId]);

  const openNewModal = () => {
    setEditingId(null);
    const defaultLoc = db.locations.find((l) => l.name === 'CAIRO') || db.locations[0];
    const locIdStr = defaultLoc ? String(defaultLoc.id) : '';
    const firstTrk = locIdStr
      ? db.tracks.find((t) => t.location_id === Number(locIdStr))
      : null;

    setLocationId(locIdStr);
    setTrackId(firstTrk ? String(firstTrk.id) : '');
    setConfigId(configs[0] ? String(configs[0].id) : '');
    setTimeInput('');
    setPlace('1');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (race) => {
    setEditingId(race.id);
    setLocationId(String(race.location_id));
    setTrackId(String(race.track_id));
    setConfigId(String(race.config_id));
    setTimeInput(race.time_formatted);
    setPlace(String(race.place));
    setFormError('');
    setModalOpen(true);
  };

  const handleLocationChange = (newLocId) => {
    setLocationId(newLocId);
    const tracks = db.tracks.filter((t) => t.location_id === Number(newLocId));
    setTrackId(tracks[0] ? String(tracks[0].id) : '');
  };

  const handleConfirm = (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const next = dbActions.upsertRace(db, {
        id: editingId,
        config_id: Number(configId),
        track_id: Number(trackId),
        place: Number(place),
        time_input: timeInput,
      });
      onUpdateDb(next);
      setModalOpen(false);
      onToast(editingId ? 'Race updated' : 'New race recorded');
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDelete = (race) => {
    try {
      const next = dbActions.deleteRace(db, race.id);
      onUpdateDb(next);
      onToast('Race deleted');
    } catch (err) {
      onToast(err.message);
    }
  };

  return (
    <div className="races-screen">
      <div className="page-banner bg-navy-stripes">
        <h1 className="page-banner-title">Your races</h1>
      </div>
      <div className="magenta-bar" />

      <div className="races-body">
        <div className="races-list">
          {races.length === 0 ? (
            <div className="empty-state">
              No races yet. Tap + below to log a race result!
            </div>
          ) : (
            races.map((race) => (
              <SwipeableRow
                key={race.id}
                onEdit={() => openEditModal(race)}
                onDelete={() => handleDelete(race)}
              >
                <div className="race-row-content">
                  <span className="race-place-badge">{race.place}</span>
                  {race.car_img_path ? (
                    <img
                      src={race.car_img_path}
                      alt={race.car_name}
                      className="race-row-car-img"
                    />
                  ) : (
                    <div style={{ justifySelf: 'center' }}>
                      <FallbackCarSvg />
                    </div>
                  )}

                  <div className="race-row-loc-track">
                    <div className="race-row-loc">{race.location_name}</div>
                    <div className="race-row-track">{race.track_name}</div>
                  </div>

                  <div className="race-row-time">{race.time_formatted}</div>
                </div>
              </SwipeableRow>
            ))
          )}
        </div>

        <div className="races-add-area">
          <button
            type="button"
            className="circle-plus-btn"
            aria-label="Add race"
            onClick={openNewModal}
          >
            <CirclePlusIcon size={64} />
          </button>
        </div>

        <div className="swipe-hint">
          ← Свайп влево — удалить · Свайп вправо — редактировать →
        </div>
      </div>

      {/* Bottom navy accent strip matching Mobile-6 */}
      <div className="bg-navy-stripes" style={{ height: 22 }} />

      {/* New race / Edit race Modal (exact Mobile-4) */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-btn"
              aria-label="Close"
              onClick={() => setModalOpen(false)}
            >
              <CloseXIcon size={24} />
            </button>

            <h2 className="modal-title">{editingId ? 'Edit race' : 'New race'}</h2>

            <form className="form-grid" onSubmit={handleConfirm}>
              <div className="form-row left-label">
                <label className="form-label">Location</label>
                <select
                  className="form-select"
                  value={locationId}
                  onChange={(e) => handleLocationChange(e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {db.locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row left-label">
                <label className="form-label">Track</label>
                <select
                  className="form-select"
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {availableTracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row left-label">
                <label className="form-label">Car</label>
                <select
                  className="form-select"
                  value={configId}
                  onChange={(e) => setConfigId(e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {configs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (St.{c.stage})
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
                  value={timeInput}
                  onChange={(e) => setTimeInput(e.target.value)}
                  required
                />
                <label className="form-label">Place</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  className="form-input"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  required
                />
              </div>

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
