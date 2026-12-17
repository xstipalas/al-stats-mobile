import React, { useMemo, useState } from 'react';
import { getFullConfigs, dbActions } from '../db/database';
import SwipeableRow from '../components/SwipeableRow';
import { CirclePlusIcon, CloseXIcon, FallbackCarSvg } from '../components/Icons';

export default function CarsScreen({ db, onUpdateDb, onToast }) {
  const configs = useMemo(() => getFullConfigs(db), [db]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [makeId, setMakeId] = useState('');
  const [carId, setCarId] = useState('');
  const [stage, setStage] = useState('');
  const [topSpeed, setTopSpeed] = useState('');
  const [acceleration, setAcceleration] = useState('');
  const [handling, setHandling] = useState('');
  const [nitro, setNitro] = useState('');
  const [formError, setFormError] = useState('');

  const availableCars = useMemo(() => {
    if (!makeId) return [];
    return db.cars.filter((c) => c.make_id === Number(makeId));
  }, [db.cars, makeId]);

  const openNewModal = () => {
    setEditingId(null);
    const firstMake = db.makes[0]?.id ? String(db.makes[0].id) : '';
    const firstCar = firstMake
      ? db.cars.find((c) => c.make_id === Number(firstMake))?.id
      : '';
    setMakeId(firstMake);
    setCarId(firstCar ? String(firstCar) : '');
    setStage('1');
    setTopSpeed('');
    setAcceleration('');
    setHandling('');
    setNitro('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (cfg) => {
    setEditingId(cfg.id);
    setMakeId(String(cfg.make_id));
    setCarId(String(cfg.car_id));
    setStage(String(cfg.stage));
    setTopSpeed(String(cfg.top_speed));
    setAcceleration(String(cfg.acceleration));
    setHandling(String(cfg.handling));
    setNitro(String(cfg.nitro));
    setFormError('');
    setModalOpen(true);
  };

  const handleMakeChange = (newMakeId) => {
    setMakeId(newMakeId);
    const matching = db.cars.filter((c) => c.make_id === Number(newMakeId));
    setCarId(matching[0] ? String(matching[0].id) : '');
  };

  const handleConfirm = (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const next = dbActions.upsertConfig(db, {
        id: editingId,
        car_id: Number(carId),
        stage: Number(stage),
        top_speed: topSpeed,
        acceleration,
        handling,
        nitro,
      });
      onUpdateDb(next);
      setModalOpen(false);
      onToast(editingId ? 'Car updated' : 'New car added');
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDelete = (cfg) => {
    try {
      const next = dbActions.deleteConfig(db, cfg.id);
      onUpdateDb(next);
      onToast(`${cfg.name} deleted`);
    } catch (err) {
      onToast(err.message);
    }
  };

  return (
    <div className="cars-screen bg-navy-stripes">
      <div className="page-banner">
        <h1 className="page-banner-title">Your cars</h1>
      </div>

      {/* Table Header Bar (CAR | CLASS | STAGE | T / A / H / N) */}
      <div className="cars-table-header">
        <div className="cars-th">CAR</div>
        <div className="cars-th">CLASS</div>
        <div className="cars-th">STAGE</div>
        <div className="cars-th">T / A / H / N</div>
      </div>

      {/* Car Configuration Rows with Swipe Edit / Delete */}
      <div className="cars-list">
        {configs.length === 0 ? (
          <div className="empty-state">
            Your garage is empty. Tap + below to add a car.
          </div>
        ) : (
          configs.map((cfg) => (
            <SwipeableRow
              key={cfg.id}
              onEdit={() => openEditModal(cfg)}
              onDelete={() => handleDelete(cfg)}
            >
              <div className="car-row-content">
                {cfg.car_img_path ? (
                  <img
                    src={cfg.car_img_path}
                    alt={cfg.name}
                    className="car-row-img"
                  />
                ) : (
                  <div style={{ justifySelf: 'center' }}>
                    <FallbackCarSvg />
                  </div>
                )}
                <div className="car-row-class">{cfg.class}</div>
                <div className="car-row-stage">{cfg.stage}</div>
                <div className="car-row-stats">
                  <div>
                    {Number(cfg.top_speed).toFixed(1)} / {Number(cfg.acceleration).toFixed(2)}
                  </div>
                  <div>
                    {Number(cfg.handling).toFixed(2)} / {Number(cfg.nitro).toFixed(2)}
                  </div>
                </div>
              </div>
            </SwipeableRow>
          ))
        )}
      </div>

      {/* Bottom Add Band with Circle Plus */}
      <div className="cars-add-band">
        <button
          type="button"
          className="circle-plus-btn"
          aria-label="Add car"
          onClick={openNewModal}
        >
          <CirclePlusIcon size={64} />
        </button>
      </div>

      <div className="swipe-hint">
        ← Свайп влево — удалить · Свайп вправо — редактировать →
      </div>

      {/* New car / Edit car Modal (exact Mobile-7) */}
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

            <h2 className="modal-title">{editingId ? 'Edit car' : 'New car'}</h2>

            <form className="form-grid" onSubmit={handleConfirm}>
              <div className="form-row">
                <label className="form-label">Make</label>
                <select
                  className="form-select"
                  value={makeId}
                  onChange={(e) => handleMakeChange(e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {db.makes.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <label className="form-label">Car</label>
                <select
                  className="form-select"
                  value={carId}
                  onChange={(e) => setCarId(e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {availableCars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.class})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row narrow-input">
                <label className="form-label">Stage</label>
                <input
                  type="number"
                  min="0"
                  max="6"
                  step="1"
                  className="form-input"
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  required
                />
              </div>

              <div className="form-row narrow-input">
                <label className="form-label">Top speed</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-input"
                  placeholder="270.0"
                  value={topSpeed}
                  onChange={(e) => setTopSpeed(e.target.value)}
                  required
                />
              </div>

              <div className="form-row narrow-input">
                <label className="form-label">Acceleration</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  placeholder="55.90"
                  value={acceleration}
                  onChange={(e) => setAcceleration(e.target.value)}
                  required
                />
              </div>

              <div className="form-row narrow-input">
                <label className="form-label">Handling</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  placeholder="39.13"
                  value={handling}
                  onChange={(e) => setHandling(e.target.value)}
                  required
                />
              </div>

              <div className="form-row narrow-input">
                <label className="form-label">Nitro</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  placeholder="11.68"
                  value={nitro}
                  onChange={(e) => setNitro(e.target.value)}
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
