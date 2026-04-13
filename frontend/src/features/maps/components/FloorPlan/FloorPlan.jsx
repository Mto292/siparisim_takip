import React, { useRef, useState, useEffect, useCallback } from 'react';
import './FloorPlan.css';

const DEFAULT_POSITIONS = [
  { top: '25%', left: '20%' },
  { top: '25%', left: '80%' },
  { top: '65%', left: '50%' },
  { top: '65%', left: '20%' },
  { top: '65%', left: '80%' },
  { top: '45%', left: '50%' },
];

function getDefaultPosition(index) {
  return DEFAULT_POSITIONS[index % DEFAULT_POSITIONS.length];
}

const FloorPlan = ({
  nodes       = {},   // { espId: { isOnline, beaconCount } }
  nodeNames   = {},
  positions   = {},
  assignments = {},   // { beaconMac: { espId, smoothRssi, ... } }
  whitelist   = [],   // [{ name, mac }]
  tables      = [],
  onPositionChange,
  onTablePositionChange,
}) => {
  const containerRef = useRef(null);
  const [dragging, setDragging] = useState(null);

  const getNodeName  = id  => nodeNames[id] || id;
  const getPosition  = (id, idx) => positions[id] || getDefaultPosition(idx);

  // Beacons assigned to a given ESP32
  const beaconsForEsp = espId =>
    Object.entries(assignments)
      .filter(([, a]) => a.espId === espId)
      .map(([mac]) => whitelist.find(b => b.mac === mac)?.name || mac.slice(-5));

  const handleMouseDown = useCallback((e, id, type = 'esp') => {
    e.preventDefault();
    e.stopPropagation();
    setDragging({ id, type });
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = e => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      let x = ((e.clientX - rect.left)  / rect.width)  * 100;
      let y = ((e.clientY - rect.top)   / rect.height) * 100;
      x = Math.max(6, Math.min(94, x));
      y = Math.max(6, Math.min(94, y));
      
      const posStr = { left: `${x.toFixed(1)}%`, top: `${y.toFixed(1)}%` };
      if (dragging.type === 'esp') {
        onPositionChange?.(dragging.id, posStr);
      } else if (dragging.type === 'table') {
        onTablePositionChange?.(dragging.id, posStr);
      }
    };

    const handleMouseUp = () => setDragging(null);

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup',   handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup',   handleMouseUp);
    };
  }, [dragging, onPositionChange]);

  const entries = Object.entries(nodes);

  return (
    <div className="floor-plan-container">
      <div className="floor-plan-hint">🖱 Drag to reposition</div>
      <div
        className={`floor-plan-wrapper ${dragging ? 'is-dragging' : ''}`}
        ref={containerRef}
      >
        {entries.length === 0 && (
          <div className="fp-empty">No ESP32 added to this map yet.</div>
        )}

        {entries.map(([espId, data], index) => {
          const isOnline      = data.isOnline;
          const pos           = getPosition(espId, index);
          const isDraggingThis = dragging?.id === espId && dragging?.type === 'esp';
          const displayName   = getNodeName(espId);
          const shortId       = espId.length > 8 ? espId.slice(-6) : espId;
          const myBeacons     = beaconsForEsp(espId);

          return (
            <div
              key={espId}
              className={`sensor-marker ${isOnline ? 'online' : 'offline'} ${isDraggingThis ? 'marker-dragging' : ''}`}
              style={{ top: pos.top, left: pos.left, cursor: isDraggingThis ? 'grabbing' : 'grab' }}
              onMouseDown={e => handleMouseDown(e, espId, 'esp')}
              title={`${displayName} — ${espId}`}
            >
              <div className="sensor-blip"></div>
              <div className="sensor-label-wrap">
                <span className="sensor-name">{displayName}</span>
                {displayName !== espId && <span className="sensor-id">{shortId}</span>}
              </div>

              {/* Beacon pills */}
              {myBeacons.length > 0 && (
                <div className="beacon-floor-pills">
                  {myBeacons.map((name, i) => (
                    <span key={i} className="beacon-floor-pill">{name}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {tables.map((t) => {
          const isDraggingThis = dragging?.id === t.id && dragging?.type === 'table';
          return (
            <div
              key={t.id}
              className={`table-marker ${isDraggingThis ? 'marker-dragging' : ''}`}
              style={{ top: t.top, left: t.left, cursor: isDraggingThis ? 'grabbing' : 'grab' }}
              onMouseDown={e => handleMouseDown(e, t.id, 'table')}
              title={t.name}
            >
              <div className="table-visual"></div>
              <span className="table-label">{t.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FloorPlan;
