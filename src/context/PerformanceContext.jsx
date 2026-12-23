import React, { createContext, useContext, useState, useEffect } from 'react';

const PerformanceContext = createContext({
  tier: 'MEDIUM',
  setTier: () => {},
});

export const usePerformance = () => useContext(PerformanceContext);

// Rileva la GPU reale via WebGL: evita di restare a qualità media su desktop
// con scheda grafica dedicata (es. NVIDIA RTX) solo perché deviceMemory è 8 GB.
function detectGpuTier() {
  const coarse = typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(pointer: coarse)').matches;

  let renderer = '';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    }
  } catch {
    renderer = '';
  }

  const software = /swiftshader|llvmpipe|software|softpipe/i.test(renderer);
  const dedicated = /nvidia|geforce|rtx|gtx|quadro|radeon\s+(rx|pro)|intel\s+arc|apple\s+m\d/i.test(renderer);

  if (software) return 'LOW';
  // Su touch/mobile niente preset HIGH: schermo piccolo e batteria.
  if (!coarse && dedicated) return 'HIGH';

  const deviceMemory = navigator.deviceMemory || 8;
  return deviceMemory <= 4 ? 'LOW' : deviceMemory <= 8 ? 'MEDIUM' : 'HIGH';
}

export const PerformanceMonitor = ({ children }) => {
  const [tier, setTier] = useState('MEDIUM');

  useEffect(() => {
    setTier(detectGpuTier());
  }, []);

  return (
    <PerformanceContext.Provider value={{ tier, setTier }}>
      {children}
    </PerformanceContext.Provider>
  );
};
