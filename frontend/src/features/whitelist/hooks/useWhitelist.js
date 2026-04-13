import { useState, useEffect } from "react";
import { socket } from "../../../services/socketService";
import { fetchWhitelist as fetchApiWhitelist } from "../../../services/apiService";

export function useWhitelist() {
  const [whitelist, setWhitelist] = useState([]);
  const [showWL, setShowWL] = useState(false);
  const [wlName, setWlName] = useState("");
  const [wlMac, setWlMac] = useState("");

  useEffect(() => {
    fetchApiWhitelist()
      .then(setWhitelist)
      .catch(console.error);
  }, []);

  useEffect(() => {
    const onWhitelistSync = (syncData) => setWhitelist(syncData);
    socket.on("whitelist_sync", onWhitelistSync);
    return () => {
      socket.off("whitelist_sync", onWhitelistSync);
    };
  }, []);

  const addToWhitelist = () => {
    const mac = wlMac.trim().toLowerCase();
    if (!mac) return;
    setWhitelist((prev) => {
      if (prev.some((b) => b.mac === mac)) return prev;
      const u = [...prev, { name: wlName.trim() || mac, mac }];
      socket.emit("set_whitelist", u);
      return u;
    });
    setWlName("");
    setWlMac("");
  };

  const removeFromWhitelist = (mac) => {
    setWhitelist((prev) => {
      const u = prev.filter((b) => b.mac !== mac);
      socket.emit("set_whitelist", u);
      return u;
    });
  };

  return {
    whitelist,
    showWL,
    setShowWL,
    wlName,
    setWlName,
    wlMac,
    setWlMac,
    addToWhitelist,
    removeFromWhitelist,
  };
}
