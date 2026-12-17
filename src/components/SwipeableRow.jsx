import React, { useRef, useState } from 'react';
import { EditBoxIcon, MinusBarIcon } from './Icons';

const ACTION_WIDTH = 78;

export default function SwipeableRow({ onEdit, onDelete, children }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const baseOffsetRef = useRef(0);
  const lockedAxisRef = useRef(null);

  const handlePointerStart = (clientX, clientY) => {
    startXRef.current = clientX;
    startYRef.current = clientY;
    baseOffsetRef.current = offset;
    lockedAxisRef.current = null;
    setDragging(true);
  };

  const handlePointerMove = (clientX, clientY) => {
    if (!dragging) return;
    const dx = clientX - startXRef.current;
    const dy = clientY - startYRef.current;

    if (!lockedAxisRef.current) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        lockedAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      } else {
        return;
      }
    }

    if (lockedAxisRef.current !== 'x') return;

    const raw = baseOffsetRef.current + dx;
    const clamped = Math.max(-ACTION_WIDTH - 12, Math.min(ACTION_WIDTH + 12, raw));
    setOffset(clamped);
  };

  const handlePointerEnd = () => {
    if (!dragging) return;
    setDragging(false);
    if (offset > ACTION_WIDTH * 0.42) {
      setOffset(ACTION_WIDTH);
    } else if (offset < -ACTION_WIDTH * 0.42) {
      setOffset(-ACTION_WIDTH);
    } else {
      setOffset(0);
    }
  };

  return (
    <div className="swipe-container">
      {/* Left action revealed by swiping right: White box + Edit icon */}
      <button
        type="button"
        className="swipe-action-left"
        aria-label="Edit"
        onClick={() => {
          setOffset(0);
          onEdit();
        }}
      >
        <EditBoxIcon size={34} />
      </button>

      {/* Right action revealed by swiping left: Red box + Minus icon */}
      <button
        type="button"
        className="swipe-action-right"
        aria-label="Delete"
        onClick={() => {
          setOffset(0);
          onDelete();
        }}
      >
        <MinusBarIcon size={40} />
      </button>

      {/* Foreground content */}
      <div
        className={`swipe-foreground ${dragging ? 'dragging' : ''}`}
        style={{ transform: `translateX(${offset}px)` }}
        onTouchStart={(e) => handlePointerStart(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchMove={(e) => handlePointerMove(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={handlePointerEnd}
        onTouchCancel={handlePointerEnd}
        onMouseDown={(e) => handlePointerStart(e.clientX, e.clientY)}
        onMouseMove={(e) => {
          if (dragging) handlePointerMove(e.clientX, e.clientY);
        }}
        onMouseUp={handlePointerEnd}
        onMouseLeave={() => {
          if (dragging) handlePointerEnd();
        }}
        onClick={() => {
          if (offset !== 0 && lockedAxisRef.current !== 'x') {
            setOffset(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
