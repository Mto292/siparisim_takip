import { useState } from "react";
import { useLocalStorage } from "../../../hooks/useLocalStorage";

function makeMap(name = "New Map") {
  return { id: `map-${Date.now()}`, name, espIds: [], positions: {} };
}

export function useMaps() {
  const [maps, setMaps] = useLocalStorage("maps", []);
  const [editingMap, setEditingMap] = useState(null);
  const [mapEditVal, setMapEditVal] = useState("");
  const [editingTable, setEditingTable] = useState(null);
  const [tableEditVal, setTableEditVal] = useState("");

  const addMap = () => {
    setMaps([...maps, makeMap()]);
  };

  const deleteMap = (mapId) => {
    setMaps(maps.filter((m) => m.id !== mapId));
  };

  const startRenameMap = (m) => {
    setEditingMap(m.id);
    setMapEditVal(m.name);
  };

  const saveRenameMap = (mapId) => {
    const v = mapEditVal.trim();
    if (v) setMaps(maps.map((m) => (m.id === mapId ? { ...m, name: v } : m)));
    setEditingMap(null);
  };

  const saveRenameTable = (mapId, tableId) => {
    if (tableEditVal.trim()) {
      setMaps(
        maps.map((m) => {
          if (m.id !== mapId) return m;
          const tables = (m.tables || []).map((t) =>
            t.id === tableId ? { ...t, name: tableEditVal.trim() } : t
          );
          return { ...m, tables };
        })
      );
    }
    setEditingTable(null);
  };

  const addEspToMap = (mapId, espId) => {
    setMaps(
      maps.map((m) => {
        if (m.id !== mapId || m.espIds.includes(espId)) return m;
        return { ...m, espIds: [...m.espIds, espId] };
      })
    );
  };

  const removeEspFromMap = (mapId, espId) => {
    setMaps(
      maps.map((m) => {
        if (m.id !== mapId) return m;
        const positions = { ...m.positions };
        delete positions[espId];
        return {
          ...m,
          espIds: m.espIds.filter((id) => id !== espId),
          positions,
        };
      })
    );
  };

  const handleMapPosition = (mapId, espId, pos) => {
    setMaps(
      maps.map((m) => {
        if (m.id !== mapId) return m;
        return { ...m, positions: { ...m.positions, [espId]: pos } };
      })
    );
  };

  const addTableToMap = (mapId) => {
    setMaps(
      maps.map((m) => {
        if (m.id !== mapId) return m;
        const newTable = {
          id: `table-${Date.now()}`,
          name: `Masa ${(m.tables?.length || 0) + 1}`,
          left: "50%",
          top: "50%",
        };
        return { ...m, tables: [...(m.tables || []), newTable] };
      })
    );
  };

  const removeTableFromMap = (mapId, tableId) => {
    setMaps(
      maps.map((m) => {
        if (m.id !== mapId) return m;
        return {
          ...m,
          tables: (m.tables || []).filter((t) => t.id !== tableId),
        };
      })
    );
  };

  const handleTablePosition = (mapId, tableId, pos) => {
    setMaps(
      maps.map((m) => {
        if (m.id !== mapId) return m;
        const tables = (m.tables || []).map((t) =>
          t.id === tableId ? { ...t, ...pos } : t
        );
        return { ...m, tables };
      })
    );
  };

  return {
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
  };
}
