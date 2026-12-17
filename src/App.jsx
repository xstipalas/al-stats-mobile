import React, { useEffect, useState } from 'react';
import { loadDatabase, saveDatabase } from './db/database';
import Header from './components/Header';
import HomeScreen from './screens/HomeScreen';
import LeaderboardScreen from './screens/LeaderboardScreen';
import CarsScreen from './screens/CarsScreen';
import RacesScreen from './screens/RacesScreen';
import AdminScreen from './screens/AdminScreen';

export default function App() {
  const [db, setDb] = useState(null);
  const [currentPage, setCurrentPage] = useState('home');
  const [toast, setToast] = useState('');

  useEffect(() => {
    let active = true;
    loadDatabase().then((loaded) => {
      if (active) setDb(loaded);
    });

    // Configure native Android status bar when running inside Capacitor APK
    import('@capacitor/status-bar')
      .then(({ StatusBar, Style }) => {
        StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
        StatusBar.setBackgroundColor({ color: '#000000' }).catch(() => {});
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(window.__alStatsToastTimer);
    window.__alStatsToastTimer = window.setTimeout(() => setToast(''), 2800);
  };

  const handleUpdateDb = (nextDb) => {
    setDb(nextDb);
    saveDatabase(nextDb);
  };

  const handleNavigate = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (!db) {
    return (
      <div className="app-shell bg-purple-stripes" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <h1 className="home-title">AL stats</h1>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header currentPage={currentPage} onNavigate={handleNavigate} />

      {currentPage === 'home' && (
        <HomeScreen db={db} onNavigate={handleNavigate} />
      )}

      {currentPage === 'leaderboard' && <LeaderboardScreen db={db} />}

      {currentPage === 'cars' && (
        <CarsScreen db={db} onUpdateDb={handleUpdateDb} onToast={showToast} />
      )}

      {currentPage === 'races' && (
        <RacesScreen db={db} onUpdateDb={handleUpdateDb} onToast={showToast} />
      )}

      {currentPage === 'admin' && (
        <AdminScreen db={db} onUpdateDb={handleUpdateDb} onToast={showToast} />
      )}

      {toast && <div className="toast-banner">{toast}</div>}
    </div>
  );
}
