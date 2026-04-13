import React from "react";
import {
  Radio,
  WifiOff,
  Clock,
  Pencil,
  Check,
  X,
  RefreshCw,
  Wifi,
} from "lucide-react";
import { getWifiColor, getWifiStatus, rssiPct } from "../../../utils/helpers";
import TimeAgo from "../../../components/ui/TimeAgo/TimeAgo";
import { MAX_SAMPLES } from "../../../constants";

const EspCard = React.memo(({
  espId,
  node,
  myBeacons,
  isEditing,
  editValue,
  setEditValue,
  displayName,
  getBeaconLabel,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onReset,
}) => {
  return (
    <div
      className={`glass-card esp-card ${!node.isOnline ? "node-offline" : ""}`}
    >
      <div className="esp-card-header">
        <div className="esp-icon">
          {node.isOnline ? <Radio size={18} /> : <WifiOff size={18} />}
        </div>
        <div className="esp-info">
          <div className="node-name-row">
            {isEditing ? (
              <>
                <input
                  className="node-name-input"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onSaveEdit(espId);
                    if (e.key === "Escape") onCancelEdit();
                  }}
                  autoFocus
                />
                <button
                  className="icon-btn confirm"
                  onClick={() => onSaveEdit(espId)}
                >
                  <Check size={13} />
                </button>
                <button className="icon-btn cancel" onClick={onCancelEdit}>
                  <X size={13} />
                </button>
              </>
            ) : (
              <>
                <span className="node-name">{displayName}</span>
                <button
                  className="icon-btn edit"
                  onClick={() => onStartEdit(espId)}
                >
                  <Pencil size={12} />
                </button>
              </>
            )}
          </div>
          {displayName !== espId && (
            <span className="node-esp-id">{espId}</span>
          )}
          <div className="esp-meta">
            {node.version && (
              <span className="node-version">v{node.version}</span>
            )}
            {node.isOnline && node.wifi_rssi != null && (
              <span
                className="wifi-pill"
                title="WiFi Signal Strength"
                style={{
                  color: getWifiColor(node.wifi_rssi),
                  background: `${getWifiColor(node.wifi_rssi)}15`,
                  border: `1px solid ${getWifiColor(node.wifi_rssi)}40`,
                }}
              >
                <Wifi size={10} style={{ marginRight: 3, marginBottom: 1 }} />
                <span className="wifi-text">
                  {getWifiStatus(node.wifi_rssi)}
                </span>
              </span>
            )}
            <span
              className={`online-pill ${node.isOnline ? "pill-online" : "pill-offline"}`}
            >
              {node.isOnline ? "Online" : "Offline"}
            </span>
          </div>
        </div>
        {node.isOnline && (
          <button
            className="icon-btn reset-btn"
            title="Reset"
            onClick={() => onReset(espId)}
          >
            <RefreshCw size={14} />
          </button>
        )}
      </div>

      <div className="beacon-list">
        {myBeacons.length === 0 ? (
          <div className="beacon-empty">
            {node.isOnline ? "Scanning..." : "Offline"}
          </div>
        ) : (
          myBeacons.map(([mac, asgn]) => {
            const label = getBeaconLabel(mac);
            return (
              <div key={mac} className="beacon-item">
                <div className="beacon-dot"></div>
                <div className="beacon-details">
                  <div className="beacon-name">{label}</div>
                  {label !== mac && <div className="beacon-mac">{mac}</div>}
                  <div className="beacon-rssi-row">
                    <div className="rssi-bar-wrap">
                      <div
                        className="rssi-bar"
                        style={{
                          width: `${rssiPct(asgn.smoothRssi)}%`,
                        }}
                      ></div>
                    </div>
                    <span className="rssi-val">{asgn.smoothRssi} dBm</span>
                    <span className="sample-count">
                      {asgn.readings}/{MAX_SAMPLES}
                    </span>
                    {asgn.lastSeen && (
                      <span className="last-seen">
                        <Clock size={10} />
                        <TimeAgo ts={asgn.lastSeen} />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});

export default EspCard;
