import React from "react";
import { MapPin, Pencil, Check, X, Trash2, Plus } from "lucide-react";
import FloorPlan from "./FloorPlan/FloorPlan";

const MapCard = React.memo(({
  map,
  editingMap,
  mapEditVal,
  setMapEditVal,
  saveRenameMap,
  setEditingMap,
  startRenameMap,
  deleteMap,
  availableEsps,
  espNodes,
  getNodeName,
  editingTable,
  tableEditVal,
  setTableEditVal,
  saveRenameTable,
  setEditingTable,
  removeEspFromMap,
  addEspToMap,
  removeTableFromMap,
  addTableToMap,
  mapNodes,
  nodeNames,
  assignments,
  whitelist,
  handleMapPosition,
  handleTablePosition,
}) => {
  return (
    <div className="glass-card map-card">
      <div className="map-card-header">
        <MapPin size={16} className="text-accent" />
        {editingMap === map.id ? (
          <>
            <input
              className="map-name-input"
              value={mapEditVal}
              onChange={(e) => setMapEditVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveRenameMap(map.id);
                if (e.key === "Escape") setEditingMap(null);
              }}
              autoFocus
            />
            <button
              className="icon-btn confirm"
              onClick={() => saveRenameMap(map.id)}
            >
              <Check size={13} />
            </button>
            <button
              className="icon-btn cancel"
              onClick={() => setEditingMap(null)}
            >
              <X size={13} />
            </button>
          </>
        ) : (
          <>
            <span className="map-title">{map.name}</span>
            <button
              className="icon-btn edit"
              onClick={() => startRenameMap(map)}
            >
              <Pencil size={12} />
            </button>
          </>
        )}
        <button
          className="icon-btn cancel map-delete"
          onClick={() => deleteMap(map.id)}
          title="Delete map"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="map-esp-controls">
        {map.espIds.map((id) => (
          <span
            key={id}
            className={`map-esp-chip ${espNodes[id]?.isOnline ? "" : "chip-offline"}`}
          >
            {getNodeName(id)}
            <button onClick={() => removeEspFromMap(map.id, id)}>×</button>
          </span>
        ))}
        {availableEsps.length > 0 && (
          <select
            className="map-esp-select"
            value=""
            onChange={(e) => {
              if (e.target.value) addEspToMap(map.id, e.target.value);
              e.target.value = "";
            }}
          >
            <option value="">+ Add ESP32</option>
            {availableEsps.map((id) => (
              <option key={id} value={id}>
                {getNodeName(id)}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="map-esp-controls" style={{ marginTop: "0.5rem" }}>
        {(map.tables || []).map((t) => (
          <span
            key={t.id}
            className="map-esp-chip"
            style={{
              background: "rgba(251, 146, 60, 0.15)",
              borderColor: "rgba(251, 146, 60, 0.3)",
              color: "#fdba74",
            }}
          >
            {editingTable === t.id ? (
              <input
                autoFocus
                value={tableEditVal}
                onChange={(e) => setTableEditVal(e.target.value)}
                onBlur={() => saveRenameTable(map.id, t.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveRenameTable(map.id, t.id);
                  if (e.key === "Escape") setEditingTable(null);
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#fff",
                  width: "60px",
                  outline: "none",
                }}
              />
            ) : (
              <>
                <span
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setEditingTable(t.id);
                    setTableEditVal(t.name);
                  }}
                  title="İsmini değiştirmek için tıklayın"
                >
                  📋 {t.name}
                </span>
                <button onClick={() => removeTableFromMap(map.id, t.id)}>
                  ×
                </button>
              </>
            )}
          </span>
        ))}
        <button
          className="send-btn"
          style={{
            padding: "0.2rem 0.6rem",
            fontSize: "0.75rem",
            height: "26px",
          }}
          onClick={() => addTableToMap(map.id)}
        >
          <Plus size={12} style={{ marginRight: 2 }} /> Masa Ekle
        </button>
      </div>

      <div className="map-floor-view">
        <FloorPlan
          nodes={mapNodes(map)}
          nodeNames={nodeNames}
          positions={map.positions}
          assignments={assignments}
          whitelist={whitelist}
          tables={map.tables || []}
          onPositionChange={(espId, pos) => handleMapPosition(map.id, espId, pos)}
          onTablePositionChange={(tableId, pos) => handleTablePosition(map.id, tableId, pos)}
        />
      </div>
    </div>
  );
});

export default MapCard;
