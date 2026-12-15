import React, { useEffect, useState } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { SceneProvider, useScene } from './context/SceneContext';
import { PerformanceMonitor, usePerformance } from './context/PerformanceContext';
import { CorridorRoom } from './components/canvas/rooms/Corridor/CorridorRoom';
import { StudioRoom } from './components/canvas/rooms/Studio/StudioRoom';
import { GalleryRoom } from './components/canvas/rooms/Gallery/GalleryRoom';

// Punto focale per stanza (dove punta la camera / orbit)
const ROOM_TARGETS = {
  corridor: [0, 0.5, -6],
  studio: [0, 0.6, -4],
  gallery: [0, 0.6, -5.5],
};

// Controlli mouse (orbit) con limiti e reset camera al cambio stanza.
// Nota: zoomare tutto indietro NON esce dalla stanza (si resta al massimo di distanza).

// Viewport corrente: serve per layout mobile e per indicare i gesti touch
function useViewport() {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    isCoarse: typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({
        width: window.innerWidth,
        isCoarse: window.matchMedia('(pointer: coarse)').matches,
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return { ...viewport, isMobile: viewport.width <= 640 };
}

function CameraControls({ room }) {
  const { camera } = useThree();
  const target = ROOM_TARGETS[room] || ROOM_TARGETS.corridor;
  const isCoarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    camera.position.set(0, 0.7, 2.4);
    camera.lookAt(target[0], target[1], target[2]);
  }, [room]);

  // FOV responsivo: in verticale (mobile) la camera si allarga per tenere
  // in quadro porte e scena, come in orizzontale su desktop.
  useEffect(() => {
    const applyFov = () => {
      const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      const fov = aspect >= 1.3 ? 60 : aspect >= 1 ? 68 : aspect >= 0.75 ? 76 : 84;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    };
    applyFov();
    window.addEventListener('resize', applyFov);
    return () => window.removeEventListener('resize', applyFov);
  }, [camera]);

  return (
    <OrbitControls
      makeDefault
      target={target}
      enablePan={false}
      enableZoom
      minDistance={2.5}
      maxDistance={9}
      minPolarAngle={Math.PI / 2}
      maxPolarAngle={Math.PI / 2}
      minAzimuthAngle={-Math.PI / 4}
      maxAzimuthAngle={Math.PI / 4}
      enableDamping
      dampingFactor={0.09}
      rotateSpeed={isCoarse ? 0.85 : 0.6}
      zoomSpeed={isCoarse ? 1 : 0.7}
      touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE }}
    />
  );
}

// Avanzamento touch: tiene premuto +/- per dolly verso/da il bersaglio
// (equivalente del pizzica, ma con un solo dito, per andare verso le porte).
function DollyController() {
  const { camera, controls } = useThree();
  const dirRef = React.useRef(0);

  useEffect(() => {
    const onDolly = (e) => { dirRef.current = e.detail || 0; };
    window.addEventListener('bolly:dolly', onDolly);
    return () => window.removeEventListener('bolly:dolly', onDolly);
  }, []);

  useFrame((_, delta) => {
    const dir = dirRef.current;
    if (!dir || !controls) return;
    const target = controls.target;
    const offset = camera.position.clone().sub(target);
    const dist = offset.length();
    const newDist = THREE.MathUtils.clamp(dist - dir * delta * 3.2, 2.5, 9);
    if (Math.abs(newDist - dist) > 1e-4) {
      offset.setLength(newDist);
      camera.position.copy(target).add(offset);
    }
  });

  return null;
}

// Scroll touch verticale come la rotella del mouse: dito in su = zoom avanti
// (verso le porte), dito in giù = zoom indietro. Solo per pointerType touch.
function TouchScrollZoom() {
  const { camera, controls, gl } = useThree();

  useEffect(() => {
    const dom = gl.domElement;
    let activeId = null;
    let lastY = 0;

    const applyZoom = (dy) => {
      if (!controls || !controls.enabled) return;
      const target = controls.target;
      const offset = camera.position.clone().sub(target);
      const dist = offset.length();
      const factor = Math.exp(dy * 0.0035);
      const newDist = THREE.MathUtils.clamp(dist * factor, 2.5, 9);
      if (Math.abs(newDist - dist) > 1e-4) {
        offset.setLength(newDist);
        camera.position.copy(target).add(offset);
      }
    };

    const onDown = (e) => {
      if (e.pointerType === 'touch' && activeId === null) {
        activeId = e.pointerId;
        lastY = e.clientY;
      }
    };
    const onMove = (e) => {
      if (e.pointerId !== activeId) return;
      const dy = e.clientY - lastY;
      lastY = e.clientY;
      applyZoom(dy);
    };
    const onUp = (e) => {
      if (e.pointerId === activeId) activeId = null;
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [camera, controls, gl]);

  return null;
}

// Abilita ombre morbide reali: gli oggetti opachi proiettano/ricono ombre
// dai faretti principali della stanza (massimo 2 per non appesantire).
function ShadowEnabler() {
  const { scene } = useThree();
  const { currentRoom } = useScene();

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      // Su mobile le ombre dinamiche sono troppo costose: si resta senza, più fluido
      if (window.matchMedia('(pointer: coarse)').matches) return;
      let spots = 0;
      scene.traverse((o) => {
        if (o.isMesh) {
          const mat = o.material;
          if (mat && mat.isMeshStandardMaterial && !mat.transparent) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        } else if (o.isSpotLight && spots < 2) {
          spots += 1;
          o.castShadow = true;
          o.shadow.mapSize.set(1024, 1024);
          o.shadow.bias = -0.0004;
          o.shadow.normalBias = 0.03;
          o.shadow.camera.near = 0.5;
          o.shadow.camera.far = 25;
        }
      });
    });
    return () => cancelAnimationFrame(id);
  }, [scene, currentRoom]);

  return null;
}

// Qualità adattiva: pixel ratio ridotto su mobile/dispositivi lenti per restare fluidi
function AdaptiveDpr() {
  const setDpr = useThree((s) => s.setDpr);
  const { tier } = usePerformance();

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse || tier === 'LOW') setDpr(1.25);
    else if (tier === 'MEDIUM') setDpr(1.5);
    else setDpr(1.75);
  }, [tier, setDpr]);

  return null;
}

// Export della scena corrente in GLB per Unreal Engine (solo con ?export nell'URL:
// premi E oppure chiama window.__exportGLB()). Esclude le sfere di hit invisibili.
function SceneExporter() {
  const { scene } = useThree();

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('export')) return;

    const runExport = async () => {
      try {
        const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
        const clone = scene.clone(true);
        const toRemove = [];
        clone.traverse((o) => {
          if (o.isMesh && o.material && o.material.transparent && o.material.opacity === 0) toRemove.push(o);
        });
        toRemove.forEach((o) => { if (o.parent) o.parent.remove(o); });
        const exporter = new GLTFExporter();
        exporter.parse(clone, (result) => {
          const blob = result instanceof ArrayBuffer
            ? new Blob([result], { type: 'model/gltf-binary' })
            : new Blob([JSON.stringify(result)], { type: 'model/gltf+json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'bolly-ink.glb';
          a.click();
          window.__bollyExportDone = true;
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        }, (err) => {
          console.error('Export GLB fallito', err);
          window.__bollyExportError = String(err);
        }, { binary: true });
      } catch (err) {
        console.error('Export GLB fallito', err);
        window.__bollyExportError = String(err);
      }
    };

    window.__exportGLB = runExport;
    const onKey = (e) => { if (e.key.toLowerCase() === 'e') runExport(); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      delete window.__exportGLB;
    };
  }, [scene]);

  return null;
}

// Contenuto 3D: stanza corrente + controlli
function SceneRoot() {
  const { currentRoom } = useScene();

  const room =
    currentRoom === 'studio' ? (
      <StudioRoom />
    ) : currentRoom === 'gallery' ? (
      <GalleryRoom />
    ) : (
      <CorridorRoom />
    );

  return (
    <>
      {room}
      <CameraControls room={currentRoom} />
    </>
  );
}

// Bottone di navigazione con stato hover coerente
function NavButton({ children, accent, onClick, compact = false }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      style={{
        ...navButtonStyle,
        ...(compact ? compactButtonStyle : null),
        borderColor: accent,
        background: hover ? 'rgba(242, 234, 217, 0.12)' : navButtonStyle.background,
      }}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {children}
    </button>
  );
}

// Overlay HTML (titolo, navigazione)
function Overlay() {
  const { currentRoom, setCurrentRoom } = useScene();
  const { isMobile, isCoarse } = useViewport();

  return (
    <div style={overlayStyle}>
      <header style={{ ...headerStyle, ...(isMobile ? { top: '16px', left: '18px' } : null) }}>
        <h1 style={{ ...brandStyle, ...(isMobile ? { fontSize: '0.8rem', letterSpacing: '0.26em' } : null) }}>Bolly Ink</h1>
        <span style={{ ...brandSubStyle, ...(isMobile ? { fontSize: '0.52rem', letterSpacing: '0.2em' } : null) }}>Tattoo Studio · Christian</span>
        <span style={brandRuleStyle} />
      </header>

      {currentRoom !== 'corridor' && (
        <button
          style={{ ...backButtonStyle, ...(isMobile ? { top: '16px', right: '16px', padding: '12px 16px', fontSize: '0.62rem', letterSpacing: '0.12em' } : null) }}
          onClick={() => setCurrentRoom('corridor')}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(242,234,217,0.12)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(12,11,10,0.42)'; }}
        >
          ← Corridoio
        </button>
      )}

      {currentRoom === 'corridor' && (
        <>
          <div style={{ ...navRowStyle, ...(isMobile ? { flexWrap: 'wrap', justifyContent: 'center', width: '100%', padding: '0 14px', boxSizing: 'border-box' } : null) }}>
            <NavButton accent="rgba(184, 154, 94, 0.55)" onClick={() => setCurrentRoom('studio')} compact={isMobile}>
              Entra nello Studio
            </NavButton>
            <NavButton accent="rgba(141, 133, 122, 0.55)" onClick={() => setCurrentRoom('gallery')} compact={isMobile}>
              Entra nella Galleria
            </NavButton>
          </div>
          <p style={{ ...hintStyle, ...(isMobile ? { bottom: 'max(14px, env(safe-area-inset-bottom))', width: '94vw', whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.5 } : null) }}>
            {isCoarse
              ? 'Tocca le porte per entrare · Scorri col dito su/giù per zoom · Trascina per guardarti intorno'
              : 'Clicca sulle porte per entrare · Trascina col mouse a destra/sinistra · Rotella per zoom'}
          </p>
        </>
      )}

      {currentRoom !== 'corridor' && (
        <p style={{ ...hintStyle, ...(isMobile ? { bottom: 'max(14px, env(safe-area-inset-bottom))', width: '94vw', whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.5 } : null) }}>
          {isCoarse
            ? 'Scorri col dito su/giù per zoom · Trascina per guardarti intorno'
            : 'Trascina a destra/sinistra per guardarti intorno · Rotella per zoom'}
        </p>
      )}

      {/* Indicatore stanza */}
      <div style={{ ...roomTagStyle, ...(isMobile ? { left: '18px', top: '74px', bottom: 'auto' } : null) }}>
        <span style={roomDotStyle} />
        {currentRoom === 'studio' ? 'Studio · Sala 01' : currentRoom === 'gallery' ? 'Galleria · Sala 02' : 'Corridoio'}
      </div>

      {/* Avanzamento touch: tieni premuto + per andare verso le porte, − per allontanarti */}
      {(isMobile || isCoarse) && (
        <div style={dollyBoxStyle}>
          <button
            type="button"
            aria-label="Avvicinati alle porte"
            style={dollyButtonStyle}
            onPointerDown={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: 1 })); }}
            onPointerUp={() => window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: 0 }))}
            onPointerLeave={() => window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: 0 }))}
            onPointerCancel={() => window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: 0 }))}
            onContextMenu={(e) => e.preventDefault()}
          >
            +
          </button>
          <button
            type="button"
            aria-label="Allontanati"
            style={dollyButtonStyle}
            onPointerDown={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: -1 })); }}
            onPointerUp={() => window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: 0 }))}
            onPointerLeave={() => window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: 0 }))}
            onPointerCancel={() => window.dispatchEvent(new CustomEvent('bolly:dolly', { detail: 0 }))}
            onContextMenu={(e) => e.preventDefault()}
          >
            −
          </button>
        </div>
      )}
    </div>
  );
}

// Schermata di caricamento con progresso (utile su rete mobile più lenta)
function LoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div style={loadingStyle}>
      <div style={loadingBrandStyle}>BOLLY INK</div>
      <div style={loadingBarOuterStyle}>
        <div style={{ ...loadingBarInnerStyle, width: `${progress}%` }} />
      </div>
      <p style={loadingTextStyle}>{Math.round(progress)}%</p>
    </div>
  );
}

function App() {
  return (
    <SceneProvider>
      <PerformanceMonitor>
        <div className="app-shell" style={{ position: 'relative', width: '100%' }} onContextMenu={(e) => e.preventDefault()}>
          <Canvas
            gl={{ antialias: true, powerPreference: 'high-performance' }}
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.7, 2.4], fov: 60 }}
            shadows="soft"
            onCreated={({ gl }) => { gl.toneMappingExposure = 1.12; }}
            background={'#0b0a09'}
          >
            <SceneRoot />
            <TouchScrollZoom />
            <AdaptiveDpr />
            <DollyController />
            <SceneExporter />
            <ShadowEnabler />
            {/* Riflessi ambientali locali (nessun file esterno): ottoni e metalli più realistici */}
            <Environment resolution={256} frames={1} environmentIntensity={0.4}>
              <group rotation={[-Math.PI / 3, 0, 0]}>
                <Lightformer form="circle" intensity={3} position={[0, 5, -9]} scale={2} color="#ffe9c4" />
                <Lightformer form="rect" intensity={1.2} position={[-5, 1, -1]} scale={[3, 1.5]} color="#cfd8e6" />
                <Lightformer form="rect" intensity={1.2} position={[5, 1, -1]} scale={[3, 1.5]} color="#ffd9a8" />
              </group>
            </Environment>
          </Canvas>
          <Overlay />
          <LoadingOverlay />
        </div>
      </PerformanceMonitor>
    </SceneProvider>
  );
}

const loadingStyle = {
  position: 'absolute',
  inset: 0,
  zIndex: 20,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '16px',
  background: '#0b0a09',
  pointerEvents: 'none',
};

const loadingBrandStyle = {
  color: '#f2ead9',
  fontFamily: "'Inter', system-ui, sans-serif",
  fontSize: '0.95rem',
  fontWeight: 600,
  letterSpacing: '0.34em',
  textTransform: 'uppercase',
};

const loadingBarOuterStyle = {
  width: 'min(320px, 72vw)',
  height: '3px',
  borderRadius: '2px',
  background: 'rgba(242, 234, 217, 0.18)',
  overflow: 'hidden',
};

const loadingBarInnerStyle = {
  height: '100%',
  borderRadius: '2px',
  background: '#c9a35c',
  transition: 'width 0.25s ease',
};

const loadingTextStyle = {
  margin: 0,
  color: 'rgba(242, 234, 217, 0.6)',
  fontFamily: "'Inter', system-ui, sans-serif",
  fontSize: '0.68rem',
  letterSpacing: '0.24em',
};

const overlayStyle = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  color: '#f2ead9',
  fontFamily: "'Inter', system-ui, sans-serif",
  background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,0.42) 100%)',
};

const headerStyle = {
  position: 'absolute',
  top: '30px',
  left: '34px',
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  textTransform: 'uppercase',
};

const brandStyle = {
  margin: 0,
  fontSize: '0.95rem',
  fontWeight: 600,
  letterSpacing: '0.34em',
};

const brandSubStyle = {
  fontSize: '0.6rem',
  letterSpacing: '0.28em',
  color: 'rgba(242, 234, 217, 0.55)',
};

const brandRuleStyle = {
  display: 'block',
  width: '42px',
  height: '1px',
  marginTop: '4px',
  background: 'rgba(242, 234, 217, 0.3)',
};

const backButtonStyle = {
  position: 'absolute',
  top: '30px',
  right: '34px',
  pointerEvents: 'auto',
  padding: '11px 20px',
  borderRadius: '2px',
  border: '1px solid rgba(242, 234, 217, 0.22)',
  background: 'rgba(12, 11, 10, 0.42)',
  backdropFilter: 'blur(10px)',
  color: '#f2ead9',
  fontSize: '0.68rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  cursor: 'pointer',
  transition: 'background 0.25s, border-color 0.25s',
};

const hintStyle = {
  position: 'absolute',
  bottom: '26px',
  left: '50%',
  transform: 'translateX(-50%)',
  fontSize: '0.62rem',
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'rgba(242, 234, 217, 0.48)',
  whiteSpace: 'nowrap',
};

const navRowStyle = {
  position: 'absolute',
  bottom: '62px',
  left: '50%',
  transform: 'translateX(-50%)',
  display: 'flex',
  gap: '12px',
  pointerEvents: 'auto',
};

const navButtonStyle = {
  padding: '13px 26px',
  borderRadius: '2px',
  border: '1px solid rgba(242, 234, 217, 0.2)',
  background: 'rgba(12, 11, 10, 0.42)',
  backdropFilter: 'blur(10px)',
  color: '#f2ead9',
  fontSize: '0.68rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  cursor: 'pointer',
  transition: 'background 0.25s, border-color 0.25s',
};

// Bottoni compatti da mobile: target touch comunque comodi (altezza ~44px)
const compactButtonStyle = {
  padding: '15px 18px',
  fontSize: '0.6rem',
  letterSpacing: '0.14em',
};

// Pulsanti touch +/− per avanzare verso le porte / allontanarsi (mobile)
const dollyBoxStyle = {
  position: 'absolute',
  right: '16px',
  bottom: '118px',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  pointerEvents: 'auto',
};

const dollyButtonStyle = {
  width: '52px',
  height: '52px',
  borderRadius: '50%',
  border: '1px solid rgba(242, 234, 217, 0.35)',
  background: 'rgba(12, 11, 10, 0.55)',
  backdropFilter: 'blur(10px)',
  color: '#f2ead9',
  fontSize: '26px',
  lineHeight: 1,
  cursor: 'pointer',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
};

const roomTagStyle = {
  position: 'absolute',
  left: '34px',
  bottom: '26px',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  fontSize: '0.62rem',
  letterSpacing: '0.24em',
  textTransform: 'uppercase',
  color: 'rgba(242, 234, 217, 0.6)',
};

const roomDotStyle = {
  width: '5px',
  height: '5px',
  borderRadius: '50%',
  background: '#c9a35c',
  boxShadow: '0 0 8px rgba(201, 163, 92, 0.8)',
};

export default App;