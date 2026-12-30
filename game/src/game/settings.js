// Configurações salvas no navegador.
const KEY = 'hissMudaSettings';
export const DEFAULTS = {
  quality: 'media', renderScale: 1, gamma: 1.0, sensitivity: 1.0, invertY: false, fov: 72,
  volMaster: 0.9, volSfx: 1.0, volAmb: 0.8, volMusic: 0.7, grain: true, calibrated: false, showFps: false,
};

export function loadSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; }
  const out = { ...DEFAULTS, ...s };
  out.save = () => {
    const copy = { ...out };
    delete copy.save;
    try { localStorage.setItem(KEY, JSON.stringify(copy)); } catch (e) { /* sem armazenamento */ }
  };
  return out;
}
