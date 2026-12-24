// Where a visit ends. A world that finishes for good calls leaveSite(); it answers false when
// leaving is switched off (?solo, or inside the gallery's frames) and the world starts over.
export const DESTINATION = 'https://www.linkedin.com/';

export function leaveSite(params) {
  if (params.has('solo') || window.top !== window) return false;
  location.href = DESTINATION;
  return true;
}
