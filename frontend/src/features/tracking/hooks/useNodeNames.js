import { useState } from "react";
import { useLocalStorage } from "../../../hooks/useLocalStorage";

export function useNodeNames() {
  const [nodeNames, setNodeNames] = useLocalStorage("nodeNames", {});
  const [editingNode, setEditingNode] = useState(null);
  const [editValue, setEditValue] = useState("");

  const getNodeName = (id) => nodeNames[id] || id;

  const startEditNode = (id) => {
    setEditingNode(id);
    setEditValue(nodeNames[id] || "");
  };

  const cancelEditNode = () => {
    setEditingNode(null);
  };

  const saveEditNode = (id) => {
    const v = editValue.trim();
    const n = { ...nodeNames };
    v ? (n[id] = v) : delete n[id];
    setNodeNames(n);
    setEditingNode(null);
  };

  return {
    nodeNames,
    editingNode,
    editValue,
    setEditValue,
    getNodeName,
    startEditNode,
    cancelEditNode,
    saveEditNode,
  };
}
