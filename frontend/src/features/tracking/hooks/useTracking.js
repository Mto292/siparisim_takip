import { useEffect, useState } from "react";
import { socket } from "../../../services/socketService";

export function useTracking() {
  const [espNodes, setEspNodes] = useState({});
  const [assignments, setAssignments] = useState({});
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const onStateUpdate = ({ espNodes: en, assignments: a }) => {
      setEspNodes(en);
      setAssignments(a);
    };

    const onNodeConnected = ({ esp_id, version, wifi_rssi }) => {
      setEspNodes((prev) => ({
        ...prev,
        [esp_id]: {
          ...prev[esp_id],
          isOnline: true,
          version: version || prev[esp_id]?.version || null,
          wifi_rssi: wifi_rssi ?? prev[esp_id]?.wifi_rssi ?? null,
          connectedAt: Date.now(),
        },
      }));
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("state_update", onStateUpdate);
    socket.on("node_connected", onNodeConnected);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("state_update", onStateUpdate);
      socket.off("node_connected", onNodeConnected);
    };
  }, []);

  return { espNodes, assignments, connected };
}
