import React, { useState } from 'react';
import { HamburgerIcon, HomeIcon } from './Icons';

export default function Header({ currentPage, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleGo = (page) => {
    setMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="top-header">
      {/* Mobile Header Bar */}
      <div className="header-bar mobile-only">
        <button
          type="button"
          className="icon-btn"
          aria-label="Menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <HamburgerIcon size={30} />
        </button>

        <button
          type="button"
          className="icon-btn"
          aria-label="Home"
          onClick={() => handleGo('home')}
        >
          <HomeIcon size={30} />
        </button>
      </div>

      {/* Desktop Header Bar (Desktop-13 / Desktop-14) */}
      <div className="desktop-nav">
        <div className="desktop-nav-left">
          <button
            type="button"
            className={`desktop-nav-btn ${currentPage === 'leaderboard' ? 'active' : ''}`}
            onClick={() => handleGo('leaderboard')}
          >
            leaderboard
          </button>
          <span className="desktop-nav-sep" />
        </div>

        <div className="desktop-nav-right">
          <span className="desktop-nav-sep" />
          <button
            type="button"
            className={`desktop-nav-btn ${currentPage === 'cars' ? 'active' : ''}`}
            onClick={() => handleGo('cars')}
          >
            cars
          </button>
          <span className="desktop-nav-sep" />
          <button
            type="button"
            className={`desktop-nav-btn ${currentPage === 'races' ? 'active' : ''}`}
            onClick={() => handleGo('races')}
          >
            races
          </button>
          <span className="desktop-nav-sep" />
          <button
            type="button"
            className="icon-btn"
            style={{ padding: '0 16px' }}
            aria-label="Home"
            onClick={() => handleGo('home')}
          >
            <HomeIcon size={28} />
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu (exact Mobile-13) */}
      {menuOpen && (
        <nav className="mobile-menu-dropdown">
          <button
            type="button"
            className={`mobile-menu-item ${currentPage === 'leaderboard' ? 'active' : ''}`}
            onClick={() => handleGo('leaderboard')}
          >
            leaderboard
          </button>
          <div className="mobile-menu-divider" />
          <button
            type="button"
            className={`mobile-menu-item ${currentPage === 'cars' ? 'active' : ''}`}
            onClick={() => handleGo('cars')}
          >
            cars
          </button>
          <div className="mobile-menu-divider" />
          <button
            type="button"
            className={`mobile-menu-item ${currentPage === 'races' ? 'active' : ''}`}
            onClick={() => handleGo('races')}
          >
            races
          </button>
          {currentPage === 'admin' && (
            <>
              <div className="mobile-menu-divider" />
              <button
                type="button"
                className="mobile-menu-item active"
                onClick={() => handleGo('admin')}
              >
                admin panel
              </button>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
