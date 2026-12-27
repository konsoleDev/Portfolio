// Follows the device setting until the visitor chooses with the button
function read() {
  try { return localStorage.getItem('motion') } catch { return null }
}
export const motionOn = (read() ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'on')) === 'on'

export function toggleMotion() {
  try { localStorage.setItem('motion', motionOn ? 'off' : 'on') } catch { return }
  location.reload()
}
