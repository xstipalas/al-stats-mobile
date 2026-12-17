import React, { useMemo } from 'react';
import { getTopCars, getFullRaces } from '../db/database';
import { FallbackCarSvg } from '../components/Icons';

export default function HomeScreen({ db, onNavigate }) {
  const top3Cars = useMemo(() => getTopCars(db).slice(0, 3), [db]);
  const last3Games = useMemo(() => getFullRaces(db).slice(0, 3), [db]);

  return (
    <div className="home-screen">
      {/* Upper Purple Section */}
      <section className="home-top-section bg-purple-stripes">
        <div className="home-hero">
          <div>
            <h1 className="home-title">AL stats</h1>
            <p className="home-subtitle">
              Track race results.
              <br />
              Find your best car.
            </p>
          </div>

          <button
            type="button"
            className="white-cta-btn"
            onClick={() => onNavigate('leaderboard')}
          >
            LEADERBOARD
          </button>
        </div>

        <h2 className="section-heading">Top 3 cars</h2>

        <div className="top-cars-list">
          {top3Cars.length === 0 ? (
            <div className="empty-state">
              No races recorded yet. Add your first race to see Top 3 cars!
            </div>
          ) : (
            top3Cars.map((car, index) => (
              <div key={car.config_id} className="top-car-card">
                <div className="top-car-rank">{index + 1}</div>

                {/* Shown on Desktop cards (Desktop-13 / Desktop-14) */}
                <div className="top-car-desktop-name">
                  <div className="top-car-make-label">{car.make_name}</div>
                  <div className="top-car-model-label">{car.model_name}</div>
                </div>

                {car.car_img_path ? (
                  <img
                    src={car.car_img_path}
                    alt={car.name}
                    className="top-car-img"
                  />
                ) : (
                  <FallbackCarSvg />
                )}

                <div className="top-car-stats">
                  <div className="top-car-stat-row">
                    <span className="top-car-stat-label">WIN PCT.</span>
                    <span className="top-car-pct">
                      {car.avg_efficiency_percent.toFixed(2)}%
                    </span>
                  </div>
                  <div className="top-car-stat-row">
                    <span className="top-car-stat-label">GAMES PLAYED</span>
                    <span className="top-car-count">{car.games_played}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          className="white-cta-btn"
          onClick={() => onNavigate('cars')}
        >
          ALL CARS
        </button>
      </section>

      {/* Lower Dark Purple Section: Last games */}
      <section className="home-bottom-section bg-dark-purple-stripes">
        <h2 className="section-heading" style={{ marginTop: 4 }}>
          Last games
        </h2>

        <div className="last-games-box">
          <div className="magenta-bar" />
          <div className="last-games-list">
            {last3Games.length === 0 ? (
              <div className="empty-state">No recent games yet.</div>
            ) : (
              last3Games.map((race) => (
                <div key={race.id} className="last-game-row">
                  <span className="race-place-badge">{race.place}</span>
                  {race.car_img_path ? (
                    <img
                      src={race.car_img_path}
                      alt={race.car_name}
                      className="last-game-car-img"
                    />
                  ) : (
                    <FallbackCarSvg />
                  )}
                  <div className="last-game-track">{race.track_name}</div>
                  <div className="last-game-time">{race.time_short}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <button
          type="button"
          className="white-cta-btn"
          onClick={() => onNavigate('races')}
        >
          ALL GAMES
        </button>
      </section>

      {/* White Footer Strip with Admin Button */}
      <footer className="admin-footer-strip">
        <button
          type="button"
          className="admin-entry-btn"
          onClick={() => onNavigate('admin')}
        >
          I&apos;m an admin!
        </button>
      </footer>
    </div>
  );
}
