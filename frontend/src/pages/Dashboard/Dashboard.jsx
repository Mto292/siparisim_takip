import React from "react";
import { Radio, Wifi, List, Send, MapPin, Map, Plus } from "lucide-react";

import { useTracking } from "../../features/tracking/hooks/useTracking";
import { useCommands } from "../../features/tracking/hooks/useCommands";
import { useNodeNames } from "../../features/tracking/hooks/useNodeNames";
import { useMaps } from "../../features/maps/hooks/useMaps";
import { useWhitelist } from "../../features/whitelist/hooks/useWhitelist";

import EspCard from "../../features/tracking/components/EspCard";
import CommandModal from "../../features/tracking/components/CommandModal";
import MapCard from "../../features/maps/components/MapCard";
import WhitelistModal from "../../features/whitelist/components/WhitelistModal";

export default function Dashboard() {
  const { espNodes, assignments, connected } = useTracking();
  const {
    nodeNames,
    editingNode,
    editValue,
    setEditValue,
    getNodeName,
    startEditNode,
    cancelEditNode,
    saveEditNode,
  } = useNodeNames();
  
  const {
    maps,
    editingMap,
    setEditingMap,
    mapEditVal,
    setMapEditVal,
    editingTable,
    setEditingTable,
    tableEditVal,
    setTableEditVal,
    addMap,
    deleteMap,
    startRenameMap,
    saveRenameMap,
    saveRenameTable,
    addEspToMap,
    removeEspFromMap,
    handleMapPosition,
    addTableToMap,
    removeTableFromMap,
    handleTablePosition,
  } = useMaps();

  const {
    whitelist,
    showWL,
    setShowWL,
    wlName,
    setWlName,
    wlMac,
    setWlMac,
    addToWhitelist,
    removeFromWhitelist,
  } = useWhitelist();

  const {
    showCmd,
    setShowCmd,
    cmdTarget,
    setCmdTarget,
    cmdJson,
    setCmdJson,
    sendResult,
    resetResult,
    handleSend,
    handleReset,
  } = useCommands();

  const espIds = Object.keys(espNodes);
  const onlineCount = espIds.filter((id) => espNodes[id].isOnline).length;
  const beaconCount = Object.keys(assignments).length;

  const getBeaconLabel = (mac) =>
    whitelist.find((b) => b.mac === mac)?.name || mac;

  const beaconsForEsp = (id) =>
    Object.entries(assignments).filter(([, a]) => a.espId === id);

  const mapNodes = (map) => {
    return Object.fromEntries(
      map.espIds.map((id) => [
        id,
        { isOnline: espNodes[id]?.isOnline ?? false },
      ])
    );
  };

  const renderEspCard = (espId) => (
    <EspCard
      key={espId}
      espId={espId}
      node={espNodes[espId]}
      myBeacons={beaconsForEsp(espId)}
      isEditing={editingNode === espId}
      editValue={editValue}
      setEditValue={setEditValue}
      displayName={getNodeName(espId)}
      getBeaconLabel={getBeaconLabel}
      onStartEdit={startEditNode}
      onCancelEdit={cancelEditNode}
      onSaveEdit={saveEditNode}
      onReset={handleReset}
    />
  );

  return (
    <div className="app-container">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="glass-header">
        <div className="header-content">
          <div className="logo">
            <Radio size={28} className="text-accent" />
            <h1>Siparişim Takip</h1>
          </div>
          <div className="header-stats">
            <div className="stat-chip">
              <Wifi size={13} /> {onlineCount} Online
            </div>
            <div className="stat-chip beacon-chip">
              📡 {beaconCount} Beacons
            </div>
          </div>
          <div className="header-right">
            <button className="send-btn wl-btn" onClick={() => setShowWL(true)}>
              <List size={15} /> Whitelist{" "}
              <span className="wl-count">{whitelist.length}</span>
            </button>
            <button className="send-btn" onClick={() => setShowCmd(true)}>
              <Send size={15} /> Send to ESP32
            </button>
            <div
              className={`status-badge ${connected ? "status-online" : "status-offline"}`}
            >
              <span className="dot"></span>
              {connected ? "Live" : "Connecting..."}
            </div>
          </div>
        </div>
      </header>

      {/* ── Main ────────────────────────────────────────────────────────────── */}
      <main className="main-content">
        <div className="dashboard-grid">
          {/* ── Left: ESP32 node list ─────────────────────────────────────── */}
          <div className="left-panel">
            {espIds.length === 0 ? (
              <div className="glass-card">
                <div className="empty-state">
                  Waiting for ESP32 connections...
                </div>
              </div>
            ) : (
              <>
                {maps.map((map) => {
                  const mapEsps = map.espIds.filter((id) =>
                    espIds.includes(id)
                  );
                  if (mapEsps.length === 0) return null;
                  return (
                    <div key={map.id} className="esp-group">
                      <div className="esp-group-header">
                        <MapPin size={15} />
                        <h3>{map.name}</h3>
                      </div>
                      <div className="esp-group-list">
                        {mapEsps.map(renderEspCard)}
                      </div>
                    </div>
                  );
                })}

                {(() => {
                  const unassigned = espIds.filter(
                    (id) => !maps.some((m) => m.espIds.includes(id))
                  );
                  if (unassigned.length === 0) return null;
                  return (
                    <div className="esp-group">
                      {maps.length > 0 && (
                        <div className="esp-group-header unassigned-header">
                          <Radio size={15} />
                          <h3>Haritaya Atanmamış</h3>
                        </div>
                      )}
                      <div className="esp-group-list">
                        {unassigned.map(renderEspCard)}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
            {resetResult && (
              <div
                className={`send-result ${resetResult.success ? "result-ok" : "result-err"}`}
              >
                {resetResult.success ? "✓" : "✗"} {resetResult.message}
              </div>
            )}
          </div>

          {/* ── Right: Multi-Map Panel ────────────────────────────────────── */}
          <div className="right-panel maps-panel">
            <div className="maps-section-header">
              <div className="maps-title">
                <Map size={18} />
                <h2>Floor Maps</h2>
              </div>
              <button className="send-btn" onClick={addMap}>
                <Plus size={14} /> Add Map
              </button>
            </div>

            {maps.length === 0 && (
              <div className="glass-card">
                <div className="empty-state">
                  No maps yet. Click "Add Map" to create one.
                </div>
              </div>
            )}

            {maps.map((map) => {
              const availableEsps = espIds.filter(
                (id) => !map.espIds.includes(id)
              );
              return (
                <MapCard
                  key={map.id}
                  map={map}
                  editingMap={editingMap}
                  mapEditVal={mapEditVal}
                  setMapEditVal={setMapEditVal}
                  saveRenameMap={saveRenameMap}
                  setEditingMap={setEditingMap}
                  startRenameMap={startRenameMap}
                  deleteMap={deleteMap}
                  availableEsps={availableEsps}
                  espNodes={espNodes}
                  getNodeName={getNodeName}
                  editingTable={editingTable}
                  tableEditVal={tableEditVal}
                  setTableEditVal={setTableEditVal}
                  saveRenameTable={saveRenameTable}
                  setEditingTable={setEditingTable}
                  removeEspFromMap={removeEspFromMap}
                  addEspToMap={addEspToMap}
                  removeTableFromMap={removeTableFromMap}
                  addTableToMap={addTableToMap}
                  mapNodes={mapNodes}
                  nodeNames={nodeNames}
                  assignments={assignments}
                  whitelist={whitelist}
                  handleMapPosition={handleMapPosition}
                  handleTablePosition={handleTablePosition}
                />
              );
            })}
          </div>
        </div>
      </main>

      <WhitelistModal
        showWL={showWL}
        setShowWL={setShowWL}
        wlName={wlName}
        setWlName={setWlName}
        wlMac={wlMac}
        setWlMac={setWlMac}
        whitelist={whitelist}
        addToWhitelist={addToWhitelist}
        removeFromWhitelist={removeFromWhitelist}
      />

      <CommandModal
        showCmd={showCmd}
        setShowCmd={setShowCmd}
        cmdTarget={cmdTarget}
        setCmdTarget={setCmdTarget}
        cmdJson={cmdJson}
        setCmdJson={setCmdJson}
        sendResult={sendResult}
        handleSend={handleSend}
        espIds={espIds}
        espNodes={espNodes}
        getNodeName={getNodeName}
      />
    </div>
  );
}
