import React, { useMemo, useState } from 'react';
import { getLeaderboardResults } from '../db/database';
import { BackChevronIcon, FallbackCarSvg } from '../components/Icons';

export default function LeaderboardScreen({ db }) {
  // step: 'locations' | 'tracks' | 'results'
  const [step, setStep] = useState('locations');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedTrack, setSelectedTrack] = useState(null);

  const locationTracks = useMemo(() => {
    if (!selectedLocation) return [];
    return db.tracks.filter((t) => t.location_id === selectedLocation.id);
  }, [db.tracks, selectedLocation]);

  const results = useMemo(() => {
    if (step !== 'results') return [];
    if (selectedTrack) {
      return getLeaderboardResults(db, { trackId: selectedTrack.id });
    }
    return getLeaderboardResults(db, { trackId: null });
  }, [db, step, selectedTrack]);

  const handleOpenAll = () => {
    setSelectedLocation(null);
    setSelectedTrack(null);
    setStep('results');
  };

  const handleSelectLocation = (loc) => {
    setSelectedLocation(loc);
    setSelectedTrack(null);
    setStep('tracks');
  };

  const handleSelectTrack = (trk) => {
    setSelectedTrack(trk);
    setStep('results');
  };

  const handleBackFromResults = () => {
    if (selectedLocation) {
      setSelectedTrack(null);
      setStep('tracks');
    } else {
      setStep('locations');
    }
  };

  return (
    <div className="leaderboard-screen">
      <div
        className="page-banner bg-purple-stripes"
        onClick={() => {
          if (step !== 'locations') {
            setStep('locations');
            setSelectedLocation(null);
            setSelectedTrack(null);
          }
        }}
        style={{ cursor: step !== 'locations' ? 'pointer' : 'default' }}
      >
        <h1 className="page-banner-title">Leaderboard</h1>
      </div>
      <div className="magenta-bar" />

      <div className="leaderboard-body">
        {/* STEP 1: Locations Grid (Mobile-12) */}
        {step === 'locations' && (
          <div className="lb-grid">
            <button
              type="button"
              className="lb-grid-cell"
              onClick={handleOpenAll}
            >
              <img
                src="./assets/loc_all.png"
                alt="ALL"
                className="lb-loc-img"
              />
            </button>

            {db.locations.map((loc) => (
              <button
                key={loc.id}
                type="button"
                className="lb-grid-cell"
                onClick={() => handleSelectLocation(loc)}
              >
                {loc.img_path ? (
                  <img
                    src={loc.img_path}
                    alt={loc.name}
                    className="lb-loc-img"
                  />
                ) : (
                  <div className="lb-loc-fallback">{loc.name}</div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* STEP 2: Tracks Grid for Selected Location (Mobile-11) */}
        {step === 'tracks' && (
          <div className="lb-grid">
            <button
              type="button"
              className="lb-grid-cell"
              onClick={() => {
                setStep('locations');
                setSelectedLocation(null);
              }}
            >
              <div className="lb-goback-arrow">
                <BackChevronIcon size={54} />
              </div>
              <span className="lb-track-name">GO BACK</span>
            </button>

            {locationTracks.map((trk) => (
              <button
                key={trk.id}
                type="button"
                className="lb-grid-cell"
                onClick={() => handleSelectTrack(trk)}
              >
                {trk.img_path ? (
                  <img
                    src={trk.img_path}
                    alt={trk.name}
                    className="lb-track-img"
                  />
                ) : (
                  <div
                    className="lb-loc-fallback"
                    style={{ width: 88, padding: '10px 6px', marginBottom: 8 }}
                  >
                    TRACK
                  </div>
                )}
                <span className="lb-track-name">{trk.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* STEP 3: Ranked Leaderboard Results (Mobile-10) */}
        {step === 'results' && (
          <div>
            <div className="lb-results-nav">
              <button
                type="button"
                className="lb-back-chip"
                onClick={handleBackFromResults}
              >
                ‹ GO BACK
              </button>
              <span className="lb-context-label">
                {selectedTrack
                  ? `${selectedLocation ? selectedLocation.name + ' · ' : ''}${selectedTrack.name}`
                  : 'ALL TRACKS (TOP 3 PER TRACK)'}
              </span>
            </div>

            {results.length === 0 ? (
              <div className="empty-state">
                No race results for this track yet. Record a race in &ldquo;Your races&rdquo;!
              </div>
            ) : (
              <div className="lb-results-list">
                {results.map((row) => (
                  <div
                    key={`${row.track_id}-${row.config_id}`}
                    className="lb-result-row"
                  >
                    {row.car_img_path ? (
                      <img
                        src={row.car_img_path}
                        alt={row.car_name}
                        className="lb-result-car-img"
                      />
                    ) : (
                      <FallbackCarSvg />
                    )}

                    <div className="lb-result-car-info">
                      <span className="lb-result-make">{row.make_name}</span>
                      <span className="lb-result-model">{row.model_name}</span>
                    </div>

                    <div className="lb-result-track">{row.track_name}</div>

                    <div className="lb-result-time-col">
                      <span className="lb-avg-label">AVG TIME</span>
                      <span className="lb-avg-val">{row.avg_time_short}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="leaderboard-footer-band bg-purple-stripes" />
    </div>
  );
}
