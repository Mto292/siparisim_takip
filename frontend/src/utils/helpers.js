export function timeAgo(now, ts) {
  if (!ts) return null;
  const s = Math.floor((now - ts) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

export const rssiPct = (r) => Math.max(0, Math.min(100, ((r + 90) / 50) * 100));

export const getWifiStatus = (r) => {
  if (r >= -50) return "Mükemmel";
  if (r >= -65) return "İyi";
  if (r >= -75) return "Orta";
  return "Zayıf";
};

export const getWifiColor = (r) => {
  if (r >= -50) return "#10b981";
  if (r >= -65) return "#34d399";
  if (r >= -75) return "#fbbf24";
  return "#ef4444";
};
