import React from "react";
import { List, X, Plus, Trash2 } from "lucide-react";

const WhitelistModal = React.memo(({
  showWL,
  setShowWL,
  wlName,
  setWlName,
  wlMac,
  setWlMac,
  whitelist,
  addToWhitelist,
  removeFromWhitelist,
}) => {
  if (!showWL) return null;

  return (
    <div
      className="popup-overlay"
      onClick={(e) => e.target === e.currentTarget && setShowWL(false)}
    >
      <div className="popup-card popup-wide">
        <div className="popup-header">
          <div className="popup-title">
            <List size={18} />
            <h3>Beacon Whitelist</h3>
          </div>
          <button className="popup-close" onClick={() => setShowWL(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="popup-body">
          <div className="wl-add-row">
            <input
              className="wl-input"
              placeholder="Name (optional)"
              value={wlName}
              onChange={(e) => setWlName(e.target.value)}
            />
            <input
              className="wl-input wl-mac"
              placeholder="MAC  e.g. ff:ff:11:8b:36:6b"
              value={wlMac}
              onChange={(e) => setWlMac(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addToWhitelist()}
            />
            <button className="wl-add-btn" onClick={addToWhitelist}>
              <Plus size={15} /> Add
            </button>
          </div>
          {whitelist.length === 0 ? (
            <div className="empty-state">No beacons yet.</div>
          ) : (
            <div className="wl-list">
              {whitelist.map((b) => (
                <div key={b.mac} className="wl-item">
                  <div className="wl-item-info">
                    <span className="wl-name">{b.name}</span>
                    <span className="wl-mac-text">{b.mac}</span>
                  </div>
                  <button
                    className="icon-btn cancel"
                    onClick={() => removeFromWhitelist(b.mac)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="wl-hint">
            Saved instantly and pushed to all connected ESP32s.
          </p>
        </div>
        <div className="popup-footer">
          <button className="popup-send" onClick={() => setShowWL(false)}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
});

export default WhitelistModal;
