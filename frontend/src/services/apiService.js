import { API_BASE } from "../constants";

export const fetchWhitelist = async () => {
  const response = await fetch(`${API_BASE}/api/whitelist`);
  if (!response.ok) {
    throw new Error('Network response was not ok');
  }
  return response.json();
};
