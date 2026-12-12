export function formatTime(seconds) {
  const value = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}
export function clampTime(seconds, duration) {
  return Math.max(0, Math.min(Number(seconds) || 0, duration));
}
export function activeTracks(tracks, seconds) {
  return tracks.filter(track => seconds >= track.start && seconds < track.end);
}
