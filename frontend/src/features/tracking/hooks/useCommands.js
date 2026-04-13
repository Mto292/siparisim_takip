import { useState, useEffect } from "react";
import { socket } from "../../../services/socketService";

export function useCommands() {
  const [showCmd, setShowCmd] = useState(false);
  const [cmdTarget, setCmdTarget] = useState("all");
  const [cmdJson, setCmdJson] = useState('{"type":"cmd","data":""}');
  const [sendResult, setSendResult] = useState(null);
  const [resetResult, setResetResult] = useState(null);

  useEffect(() => {
    const onSendResult = (r) => {
      setSendResult(r);
      setTimeout(() => setSendResult(null), 4000);
    };
    const onResetResult = (r) => {
      setResetResult(r);
      setTimeout(() => setResetResult(null), 4000);
    };

    socket.on("send_result", onSendResult);
    socket.on("reset_result", onResetResult);

    return () => {
      socket.off("send_result", onSendResult);
      socket.off("reset_result", onResetResult);
    };
  }, []);

  const handleSend = () => {
    socket.emit("send_to_esp", { target: cmdTarget, json: cmdJson });
  };

  const handleReset = (espId) => {
    socket.emit("reset_esp", { esp_id: espId });
  };

  return {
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
  };
}
