import React from "react";
import { Send, X } from "lucide-react";

const CommandModal = React.memo(({
  showCmd,
  setShowCmd,
  cmdTarget,
  setCmdTarget,
  cmdJson,
  setCmdJson,
  sendResult,
  handleSend,
  espIds,
  espNodes,
  getNodeName,
}) => {
  if (!showCmd) return null;

  return (
    <div
      className="popup-overlay"
      onClick={(e) => e.target === e.currentTarget && setShowCmd(false)}
    >
      <div className="popup-card">
        <div className="popup-header">
          <div className="popup-title">
            <Send size={18} />
            <h3>Send Command to ESP32</h3>
          </div>
          <button className="popup-close" onClick={() => setShowCmd(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="popup-body">
          <label className="popup-label">Target Node</label>
          <select
            className="popup-select"
            value={cmdTarget}
            onChange={(e) => setCmdTarget(e.target.value)}
          >
            <option value="all">All Nodes</option>
            {espIds.map((id) => (
              <option
                key={id}
                value={id}
                disabled={!espNodes[id]?.isOnline}
              >
                {getNodeName(id)}
                {!espNodes[id]?.isOnline ? " (Offline)" : ""}
              </option>
            ))}
          </select>
          <label className="popup-label">JSON Payload</label>
          <textarea
            className="popup-textarea"
            value={cmdJson}
            onChange={(e) => setCmdJson(e.target.value)}
            spellCheck={false}
            rows={6}
          />
          {sendResult && (
            <div
              className={`send-result ${sendResult.success ? "result-ok" : "result-err"}`}
            >
              {sendResult.success ? "✓" : "✗"} {sendResult.message}
            </div>
          )}
        </div>
        <div className="popup-footer">
          <button className="popup-cancel" onClick={() => setShowCmd(false)}>
            Cancel
          </button>
          <button className="popup-send" onClick={handleSend}>
            <Send size={14} /> Send
          </button>
        </div>
      </div>
    </div>
  );
});

export default CommandModal;
