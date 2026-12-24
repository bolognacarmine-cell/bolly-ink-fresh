import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { SceneProvider, useScene } from './context/SceneContext';
import { PerformanceMonitor, usePerformance } from './context/PerformanceContext';
import { MotionProvider, useMotion } from './context/MotionContext';
import { VoiceProvider } from './context/VoiceContext';
import { VoiceChip, VoiceBubble } from './components/VoiceGuide';
import { CorridorRoom } from './components/canvas/rooms/Corridor/CorridorRoom';

// Studio e Galleria vengono caricati on demand (code splitting): il primo avvio
// scarica solo il corridoio, la Galleria (e le sue immagini) solo quando si entra.
const StudioRoom = lazy(() => import('./components/canvas/rooms/Studio/StudioRoom.jsx').then((m) => ({ default: m.StudioRoom })));
const GalleryRoom = lazy(() => import('./components/canvas/rooms/Gallery/GalleryRoom.jsx').then((m) => ({ default: m.GalleryRoom })));

const WHATSAPP_URL = 'https://wa.me/393803792891';
const ROOM_LABELS = { corridor: 'Corridoio', studio: 'Studio', gallery: 'Galleria' };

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
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
    isCoarse: typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
        isCoarse: window.matchMedia('(pointer: coarse)').matches,
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return { ...viewport, isMobile: viewport.width <= 640, aspect: viewport.width / Math.max(viewport.height, 1) };
}

function CameraControls({ room }) {
  const { camera } = useThree();
  const target = ROOM_TARGETS[room] || ROOM_TARGETS.corridor;
  const isCoarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const [aspect, setAspect] = useState(() => window.innerWidth / Math.max(window.innerHeight, 1));

  // In ritratto la camera si arretra un po' (stesso punto di vista, più scena in quadro)
  useEffect(() => {
    const a = window.innerWidth / Math.max(window.innerHeight, 1);
    const k = room === 'corridor' || a >= 1 ? 1 : room === 'gallery' ? (a >= 0.75 ? 1.2 : 1.45) : (a >= 0.75 ? 1.08 : 1.18);
    camera.position.set(
      target[0] + (0 - target[0]) * k,
      target[1] + (0.7 - target[1]) * k,
      target[2] + (2.4 - target[2]) * k
    );
    camera.lookAt(target[0], target[1], target[2]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);

  // FOV responsivo: garantisce un campo orizzontale minimo (~58°) anche in
  // ritratto stretto, dove il solo FOV verticale fisso stringerebbe la scena.
  useEffect(() => {
    const applyFov = () => {
      const a = window.innerWidth / Math.max(window.innerHeight, 1);
      setAspect(a);
      const needed = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(31)) / a) * 180 / Math.PI;
      const fov = Math.round(THREE.MathUtils.clamp(needed, 60, 102));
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
      maxDistance={room === 'gallery' && aspect < 1 ? 12.5 : aspect < 1 ? 10.5 : 9}
      minPolarAngle={Math.PI / 2}
      maxPolarAngle={Math.PI / 2}
      minAzimuthAngle={isCoarse ? -1.15 : -Math.PI / 4}
      maxAzimuthAngle={isCoarse ? 1.15 : Math.PI / 4}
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
  const { tier } = usePerformance();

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
          const shadowSize = tier === 'HIGH' ? 2048 : 1024;
          o.shadow.mapSize.set(shadowSize, shadowSize);
          o.shadow.bias = -0.0004;
          o.shadow.normalBias = 0.03;
          o.shadow.camera.near = 0.5;
          o.shadow.camera.far = 25;
        }
      });
    });
    return () => cancelAnimationFrame(id);
  }, [scene, currentRoom, tier]);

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
    else setDpr(2);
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

// Segnala al DOM che la stanza corrente ha disegnato il primo frame utile:
// solo allora il loader può sparire e mostrare la scena.
function RoomReady({ room, onReady }) {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    onReady(room);
  });
  return null;
}

// Contenuto 3D: stanza corrente + controlli.
// Studio e Galleria sono lazy e sospendono finché testi/geometrie non sono pronti;
// il loader esterno copre l'attesa (fallback nullo dentro il Canvas).
function SceneRoot({ onRoomStart, onRoomReady }) {
  const { currentRoom } = useScene();

  useEffect(() => {
    onRoomStart(currentRoom);
  }, [currentRoom, onRoomStart]);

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
      <Suspense fallback={null}>
        {room}
        <RoomReady key={currentRoom} room={currentRoom} onReady={onRoomReady} />
      </Suspense>
      <CameraControls room={currentRoom} />
    </>
  );
}

// Bottone di navigazione con icona e stato hover gestito via CSS
function NavButton({ children, accent, onClick, compact = false, icon }) {
  return (
    <button
      type="button"
      className={`ui-btn bi-nav-btn${compact ? ' is-compact' : ''}`}
      style={accent ? { '--nav-accent': accent } : undefined}
      onClick={onClick}
    >
      {icon && <span className="bi-nav-icon" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}

const IconArrowLeft = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M11 18l-6-6 6-6" />
  </svg>
);

const IconDoor = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
    <path d="M10 17l5-5-5-5M15 12H3" />
  </svg>
);

const IconFrame = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="1.5" />
    <path d="M3 15l5-5 4 4 3-3 6 6" />
    <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);

// Icona "riduci animazioni": onda/vento, con barra di pausa quando attivo
const IconMotion = ({ reduced = false }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {reduced ? (
      <>
        <path d="M9 5v14M15 5v14" />
      </>
    ) : (
      <>
        <path d="M3 9c3-4 6 4 9 0s6 4 9 0" />
        <path d="M3 15c3-4 6 4 9 0s6 4 9 0" opacity="0.55" />
      </>
    )}
  </svg>
);

// Overlay HTML (titolo, navigazione)
function Overlay() {
  const { currentRoom, setCurrentRoom } = useScene();
  const { isMobile, isCoarse, aspect } = useViewport();
  const { reduced, toggle: toggleMotion } = useMotion();
  const [video, setVideo] = useState(null);
  const [artwork, setArtwork] = useState(null);
  const closeVideoRef = useRef(null);
  const closeArtworkRef = useRef(null);
  const lastFocusRef = useRef(null);

  const openVideo = (detail) => {
    if (!detail?.src) return;
    lastFocusRef.current = document.activeElement;
    setVideo(detail);
  };
  const closeVideo = () => {
    setVideo(null);
    if (lastFocusRef.current && typeof lastFocusRef.current.focus === 'function') {
      lastFocusRef.current.focus();
    }
  };

  // Zoom dettaglio di un quadro (click su qualsiasi stampa/quadro 3D)
  const [artScale, setArtScale] = useState(1);
  const [artPan, setArtPan] = useState({ x: 0, y: 0 });
  const [artPanning, setArtPanning] = useState(false);
  const artWrapRef = useRef(null);
  const artImgRef = useRef(null);
  const artDragRef = useRef(null);
  const openArtwork = (detail) => {
    if (!detail?.src) return;
    lastFocusRef.current = document.activeElement;
    setArtScale(1);
    setArtPan({ x: 0, y: 0 });
    setArtwork(detail);
  };

  // Dentro lo zoom: click per ingrandire ancora, trascina per scorrere i dettagli, rotella per lo zoom
  const clampArtPan = (pan, scale) => {
    const wrap = artWrapRef.current;
    const img = artImgRef.current;
    if (!wrap || !img) return pan;
    const maxX = Math.max(0, (img.clientWidth * scale - wrap.clientWidth) / 2);
    const maxY = Math.max(0, (img.clientHeight * scale - wrap.clientHeight) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, pan.x)),
      y: Math.max(-maxY, Math.min(maxY, pan.y)),
    };
  };
  const onArtPointerDown = (e) => {
    if (artScale <= 1) return;
    artDragRef.current = { startX: e.clientX, startY: e.clientY, panX: artPan.x, panY: artPan.y, moved: false };
    setArtPanning(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onArtPointerMove = (e) => {
    const d = artDragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    setArtPan(clampArtPan({ x: d.panX + dx, y: d.panY + dy }, artScale));
  };
  const onArtPointerUp = () => {
    artDragRef.current = artDragRef.current?.moved ? { moved: true } : null;
    setArtPanning(false);
  };
  const onArtImageClick = () => {
    if (artDragRef.current?.moved) { artDragRef.current = null; return; }
    if (artScale <= 1) {
      setArtScale(2.5);
    } else {
      setArtScale(1);
      setArtPan({ x: 0, y: 0 });
    }
  };
  const onArtWheel = (e) => {
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    const next = Math.max(1, Math.min(3.5, artScale * factor));
    setArtScale(next);
    setArtPan(next <= 1.01 ? { x: 0, y: 0 } : clampArtPan(artPan, next));
  };
  const closeArtwork = () => {
    setArtwork(null);
    if (lastFocusRef.current && typeof lastFocusRef.current.focus === 'function') {
      lastFocusRef.current.focus();
    }
  };

  // Le stampe 3D con video chiedono l'apertura via evento (come 'bolly:dolly')
  useEffect(() => {
    const onOpenVideo = (e) => openVideo(e.detail);
    window.addEventListener('bolly:open-video', onOpenVideo);
    return () => window.removeEventListener('bolly:open-video', onOpenVideo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // I quadri 3D chiedono lo zoom/dettaglio via evento (come 'bolly:open-video')
  useEffect(() => {
    const onOpenArtwork = (e) => openArtwork(e.detail);
    window.addEventListener('bolly:open-artwork', onOpenArtwork);
    return () => window.removeEventListener('bolly:open-artwork', onOpenArtwork);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Con il dialogo aperto: focus sulla X di chiusura ed Esc per chiudere
  useEffect(() => {
    if (!video) return;
    closeVideoRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') closeVideo(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video]);

  useEffect(() => {
    if (!artwork) return;
    closeArtworkRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') closeArtwork(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artwork]);

  // Da tastiera: Esc chiude i modali (sopra) oppure torna al corridoio
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || video || artwork) return;
      if (currentRoom !== 'corridor') setCurrentRoom('corridor');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentRoom, video, artwork, setCurrentRoom]);

  return (
    <div className="bi-overlay">
      <header className="bi-header">
        <img className="bi-emblem" src="/brand-emblem.webp" alt="" width="48" height="48" aria-hidden="true" />
        <div className="bi-brand-text">
          <h1 className="bi-brand">Bolly Ink</h1>
          <span className="bi-brand-sub">Tattoo Studio · Christian</span>
          <span className="bi-brand-rule" />
        </div>
      </header>

      <div className="bi-top-right">
        <button
          type="button"
          className="ui-btn bi-chip bi-motion-chip"
          aria-pressed={reduced}
          aria-label={reduced ? 'Riattiva le animazioni' : 'Riduci le animazioni'}
          title={reduced ? 'Riattiva le animazioni' : 'Riduci le animazioni (movimento ridotto)'}
          onClick={toggleMotion}
        >
          <IconMotion reduced={reduced} />
          <span className="bi-motion-label">{reduced ? 'Animazioni off' : 'Riduci animazioni'}</span>
        </button>
        <VoiceChip />
        {currentRoom !== 'corridor' && (
          <button
            type="button"
            className="ui-btn bi-chip bi-back"
            onClick={() => setCurrentRoom('corridor')}
            aria-keyshortcuts="Escape"
            title="Torna al corridoio (Esc)"
          >
            <IconArrowLeft />
            <span>Corridoio</span>
          </button>
        )}
      </div>

      <VoiceBubble />

      {currentRoom === 'corridor' && (
        <>
          <nav className="bi-nav" aria-label="Stanze dello studio">
            <NavButton accent="rgba(201, 163, 92, 0.55)" onClick={() => setCurrentRoom('studio')} compact={isMobile} icon={<IconDoor />}>
              Entra nello Studio
            </NavButton>
            <NavButton accent="rgba(141, 133, 122, 0.55)" onClick={() => setCurrentRoom('gallery')} compact={isMobile} icon={<IconFrame />}>
              Entra nella Galleria
            </NavButton>
          </nav>
          <p className="bi-hint">
            {isCoarse
              ? 'Tocca le porte per entrare · Tocca un quadro per ingrandirlo · Scorri col dito su/giù per zoom'
              : 'Clicca sulle porte per entrare · Clicca un quadro per i dettagli · Rotella per zoom'}
          </p>
        </>
      )}

      {currentRoom !== 'corridor' && (
        <p className="bi-hint">
          {currentRoom === 'gallery'
            ? (isCoarse
              ? 'Tocca un quadro per ingrandirlo · quelli con VIDEO si vedono sullo schermo centrale'
              : 'Clicca un quadro per i dettagli · I badge VIDEO si proiettano sullo schermo · Trascina il salottino per spostarlo (Alt per ruotarlo) · Rotella per zoom')
            : (isCoarse
              ? 'Tocca un quadro per ingrandirlo · Scorri col dito su/giù per zoom'
              : 'Clicca un quadro per i dettagli · Rotella per zoom')}
        </p>
      )}

      {/* Indicatore stanza */}
      <div
        className="bi-room-tag"
        aria-label={currentRoom === 'studio' ? 'Studio, Sala 01' : currentRoom === 'gallery' ? 'Galleria, Sala 02' : 'Corridoio'}
        style={isMobile ? { top: '70px', left: '16px', bottom: 'auto' } : undefined}
      >
        <span className="bi-room-dot" aria-hidden="true" />
        {/* Su mobile solo il pallino: il testo occuperebbe spazio sulla scena */}
        {!isMobile && (currentRoom === 'studio' ? 'Studio · Sala 01' : currentRoom === 'gallery' ? 'Galleria · Sala 02' : 'Corridoio')}
      </div>

      {/* In ritratto stretto il campo orizzontale si stringe: suggerisci la rotazione */}
      {(isMobile || isCoarse) && aspect < 1 && (
        <div className="bi-rotate-hint">⟳ Per favore, ruota il dispositivo</div>
      )}

      {/* Rotazione del salottino in Galleria: tieni premuto per ruotare a 360° */}
      {currentRoom === 'gallery' && (
        <div style={{ ...sofaBoxStyle, bottom: isMobile ? '248px' : '118px' }}>
          <button
            type="button"
            className="ui-btn bi-round-btn"
            aria-label="Ruota il salottino in senso antiorario"
            style={dollyButtonStyle}
            onPointerDown={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: 1 })); }}
            onPointerUp={() => window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: 0 }))}
            onPointerLeave={() => window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: 0 }))}
            onPointerCancel={() => window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: 0 }))}
            onContextMenu={(e) => e.preventDefault()}
          >
            ⟲
          </button>
          <button
            type="button"
            className="ui-btn bi-round-btn"
            aria-label="Ruota il salottino in senso orario"
            style={dollyButtonStyle}
            onPointerDown={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: -1 })); }}
            onPointerUp={() => window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: 0 }))}
            onPointerLeave={() => window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: 0 }))}
            onPointerCancel={() => window.dispatchEvent(new CustomEvent('bolly:sofa-rot', { detail: 0 }))}
            onContextMenu={(e) => e.preventDefault()}
          >
            ⟳
          </button>
        </div>
      )}

      {/* Avanzamento touch: tieni premuto + per andare verso le porte, − per allontanarti */}
      {(isMobile || isCoarse) && (
        <div style={dollyBoxStyle}>
          <button
            type="button"
            className="ui-btn bi-round-btn"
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
            className="ui-btn bi-round-btn"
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

      {video && (
        <div
          className="ui-fade bi-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Video: ${video.title}`}
          onClick={closeVideo}
        >
          <div className="ui-rise bi-modal" onClick={(e) => e.stopPropagation()}>
            <div className="bi-modal-head">
              <h2 className="bi-modal-title">{video.title}</h2>
              <button
                ref={closeVideoRef}
                type="button"
                className="bi-modal-close"
                onClick={closeVideo}
                aria-label="Chiudi video"
              >
                ×
              </button>
            </div>
            <video
              key={video.src}
              src={video.src}
              poster={video.poster}
              controls
              autoPlay
              playsInline
              preload="metadata"
              className="bi-modal-video"
              aria-label={video.description}
            />
            <p className="bi-modal-desc">{video.description}</p>
          </div>
        </div>
      )}

      {/* Zoom dettaglio quadro: click su un quadro/stampa 3D lo ingrandisce qui,
          a piena risoluzione, per vedere i dettagli del tatuaggio */}
      {artwork && (
        <div
          className="ui-fade bi-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Dettaglio: ${artwork.title || 'quadro'}`}
          onClick={closeArtwork}
        >
          <div className="ui-rise bi-modal is-wide" onClick={(e) => e.stopPropagation()}>
            <div className="bi-modal-head">
              <h2 className="bi-modal-title">{artwork.title || 'Dettaglio'}</h2>
              <button
                ref={closeArtworkRef}
                type="button"
                className="bi-modal-close"
                onClick={closeArtwork}
                aria-label="Chiudi dettaglio"
              >
                ×
              </button>
            </div>
            <div
              ref={artWrapRef}
              className="bi-art-wrap"
              style={{
                cursor: artScale > 1 ? (artPanning ? 'grabbing' : 'grab') : 'zoom-in',
                touchAction: artScale > 1 ? 'none' : 'auto',
              }}
              onPointerDown={onArtPointerDown}
              onPointerMove={onArtPointerMove}
              onPointerUp={onArtPointerUp}
              onPointerCancel={onArtPointerUp}
              onWheel={onArtWheel}
              onClick={onArtImageClick}
            >
              <img
                key={artwork.src}
                ref={artImgRef}
                src={artwork.src}
                alt={artwork.description || artwork.title || 'Quadro ingrandito'}
                className="bi-art-img"
                style={{
                  transform: `translate(${artPan.x}px, ${artPan.y}px) scale(${artScale})`,
                  transition: artPanning ? 'none' : 'transform 0.25s ease',
                }}
                draggable={false}
              />
            </div>
            <div className="bi-art-hint">
              <span>
                {artScale > 1
                  ? 'Trascina per scorrere i dettagli · Rotella per zoom · Clicca per ridurre'
                  : 'Clicca l’immagine per ingrandirla e scorrerne i dettagli'}
              </span>
              <button
                type="button"
                className="bi-art-zoom"
                onClick={() => {
                  if (artScale <= 1) setArtScale(2.5);
                  else { setArtScale(1); setArtPan({ x: 0, y: 0 }); }
                }}
                aria-label={artScale > 1 ? 'Riduci immagine' : 'Ingrandisci immagine'}
              >
                {artScale > 1 ? '− Riduci' : '+ Ingrandisci'}
              </button>
            </div>
            {artwork.description && <p className="bi-modal-desc">{artwork.description}</p>}
            {artwork.video && (
              <button
                type="button"
                className="bi-art-video-btn"
                onClick={() => {
                  const detail = { src: artwork.video, poster: artwork.poster || artwork.src, title: artwork.title, description: artwork.description };
                  setArtwork(null);
                  openVideo(detail);
                }}
              >
                ▶ Guarda il video
              </button>
            )}
          </div>
        </div>
      )}

      {/* Testo per motori di ricerca e screen reader (visivamente nascosto):
          la scena 3D è un canvas, qui c'è la descrizione leggibile dello studio */}
      <section className="bi-seo" aria-label="Bolly Ink — Tattoo Studio di Christian">
        <h2>Bolly Ink — Tattoo Studio di Christian</h2>
        <p>
          Bolly Ink è lo studio di tatuaggi di Christian. Il sito è un&apos;esperienza 3D immersiva:
          nel corridoio Christian accoglie i visitatori, dalla porta dello Studio (Sala 01) si entra
          nella postazione di lavoro e dalla porta della Galleria (Sala 02) si esplorano i tatuaggi
          realizzati, con video e dettagli ingrandibili.
        </p>
        <p>
          Stili e lavori: blackwork, black &amp; grey realistico, giapponese, cybersigilism, lettering
          e flash. Tra i tatuaggi in galleria: tigre di fuoco, fossa dei leoni, maschera oni, geisha,
          teschio, volto bendato, koi e onde, spada, corona, guerriero, tempio e arte x anima.
        </p>
        <p>
          Per informazioni, disponibilità e preventivi scrivi a Christian su WhatsApp al
          +39 380 379 2891 oppure visita il profilo Instagram @bolly_ink_ e TikTok @__bolly_ink.
        </p>
      </section>
    </div>
  );
}

// Schermata di caricamento: copre dal primo paint fino al primo frame della stanza.
// La percentuale è indicativa (tempo trascorso) e salta a 100% quando la scena è pronta.
function LoadingOverlay({ loading, room }) {
  const [visible, setVisible] = useState(loading);
  const [pct, setPct] = useState(loading ? 8 : 0);
  const startRef = useRef(0);
  const showTimer = useRef(null);
  const hideTimer = useRef(null);

  useEffect(() => {
    clearTimeout(showTimer.current);
    if (loading) {
      clearTimeout(hideTimer.current);
      // Al primo avvio il loader è già visibile; nei passaggi di stanza si mostra
      // solo se il caricamento dura più di un attimo (evita lampi fastidiosi).
      const delay = visible && pct < 100 ? 0 : 130;
      showTimer.current = setTimeout(() => {
        startRef.current = Date.now();
        setPct(8);
        setVisible(true);
      }, delay);
    } else if (visible) {
      setPct(100);
      hideTimer.current = setTimeout(() => setVisible(false), 340);
    }
    return () => clearTimeout(showTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  useEffect(() => {
    if (!visible || !loading) return undefined;
    const id = setInterval(() => {
      const elapsed = Date.now() - startRef.current;
      const target = Math.min(90, 8 + elapsed * 0.03);
      setPct((p) => (p < target ? Math.min(90, p + Math.max(0.8, (target - p) * 0.25)) : p));
    }, 150);
    return () => clearInterval(id);
  }, [visible, loading]);

  if (!visible) return null;
  const pctInt = Math.round(pct);
  const label = ROOM_LABELS[room] || 'Studio';
  return (
    <div className="bi-loading" role="status" aria-live="polite" aria-label={`Caricamento ${label}`}>
      <img className="bi-loading-emblem" src="/brand-emblem.webp" alt="" width="88" height="88" aria-hidden="true" />
      <div className="bi-loading-brand">BOLLY INK</div>
      <div className="bi-loading-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pctInt} aria-label={`Caricamento ${label}`}>
        <span style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="bi-loading-pct">{pctInt}% · {label}</p>
    </div>
  );
}

// True se il browser riesce a creare un contesto WebGL (2 o 1)
function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
  } catch {
    return false;
  }
}

// Sospende volutamente il render quando la scheda non è visibile (risparmio batteria/GPU)
function usePageHidden() {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.visibilityState === 'hidden');
  useEffect(() => {
    const onChange = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return hidden;
}

// Errori di rendering nella scena 3D: invece di una pagina nera mostra un messaggio utile
class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    this.props.onError?.(error);
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}

const FATAL_MESSAGES = {
  webgl: 'Questo dispositivo o browser non supporta WebGL, la tecnologia necessaria per la scena 3D. Puoi comunque conoscere lo studio e prenotare su WhatsApp.',
  context: 'Il contesto grafico 3D è andato perso (succede ad esempio se la scheda resta in background a lungo). Ricarica la pagina per rientrare nello studio.',
  scene: 'La scena 3D non si è caricata correttamente. Ricarica la pagina; se il problema continua scrivici su WhatsApp.',
};

// Schermata di riserva (niente WebGL, errore di caricamento): testo leggibile e contatti
function FatalScreen({ reason }) {
  return (
    <div className="bi-fatal" role="alert">
      <img src="/brand-emblem.webp" alt="" width="72" height="72" aria-hidden="true" />
      <h2>Bolly Ink — Tattoo Studio di Christian</h2>
      <p>{FATAL_MESSAGES[reason] || FATAL_MESSAGES.scene}</p>
      <div className="bi-fatal-actions">
        <button type="button" className="ui-btn bi-fatal-btn is-primary" onClick={() => window.location.reload()}>
          Ricarica la pagina
        </button>
        <a className="ui-btn bi-fatal-btn" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          Prenota su WhatsApp
        </a>
      </div>
      <p className="bi-fatal-note">
        Tattoo studio di Christian · +39 380 379 2891 ·{' '}
        <a href="https://www.instagram.com/bolly_ink_/" target="_blank" rel="noopener noreferrer">Instagram @bolly_ink_</a>
        {' · '}
        <a href="https://www.tiktok.com/@__bolly_ink" target="_blank" rel="noopener noreferrer">TikTok @__bolly_ink</a>
      </p>
    </div>
  );
}

function App() {
  const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const viewport = useViewport();
  const pageHidden = usePageHidden();
  // In verticale su touch mostriamo "ruota il dispositivo": una volta pronta la stanza,
  // il render viene sospeso (niente GPU/batteria sprecata dietro l'avviso).
  const orientationBlocked = (viewport.isMobile || viewport.isCoarse) && viewport.aspect < 1;

  const [fatal, setFatal] = useState(() => (hasWebGL() ? null : 'webgl'));
  const [loading, setLoading] = useState(true);
  const [loadingRoom, setLoadingRoom] = useState('corridor');
  // Stanze già mostrate almeno una volta: il loader compare solo al primo ingresso
  const loadedRoomsRef = useRef(new Set());

  const handleRoomStart = useCallback((room) => {
    setLoadingRoom(room);
    if (!loadedRoomsRef.current.has(room)) setLoading(true);
  }, []);

  const handleRoomReady = useCallback((room) => {
    loadedRoomsRef.current.add(room);
    setLoading(false);
  }, []);

  // Toglie lo splash statico di index.html quando React ha già il proprio loader
  useEffect(() => {
    const boot = document.getElementById('bi-boot');
    if (!boot) return undefined;
    const fade = setTimeout(() => {
      boot.classList.add('is-out');
      setTimeout(() => boot.remove(), 500);
    }, 350);
    return () => clearTimeout(fade);
  }, []);

  const frameloop = pageHidden || (orientationBlocked && !loading) ? 'never' : 'always';

  return (
    <MotionProvider>
      <SceneProvider>
        <VoiceProvider>
          <PerformanceMonitor>
            <div className="app-shell" style={{ position: 'relative', width: '100%' }} onContextMenu={(e) => e.preventDefault()}>
              {fatal ? (
                <FatalScreen reason={fatal} />
              ) : (
                <>
                  <SceneErrorBoundary
                    onError={(err) => {
                      console.error('Errore scena 3D', err);
                      setFatal('scene');
                    }}
                    fallback={null}
                  >
                    <Canvas
                      gl={{ antialias: true, powerPreference: 'high-performance' }}
                      dpr={[1, 2]}
                      camera={{ position: [0, 0.7, 2.4], fov: 60 }}
                      shadows="soft"
                      frameloop={frameloop}
                      onCreated={({ gl }) => {
                        gl.toneMappingExposure = 1.12;
                        gl.domElement.addEventListener('webglcontextlost', (e) => {
                          e.preventDefault();
                          setFatal('context');
                        }, { once: true });
                      }}
                      background={'#0b0a09'}
                    >
                      <SceneRoot onRoomStart={handleRoomStart} onRoomReady={handleRoomReady} />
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
                      {/* Bloom WebGL solo su schermi non-touch (desktop): bagliore su lampade/parti luminose 3D */}
                      {!isCoarsePointer && (
                        <EffectComposer multisampling={4}>
                          <Bloom intensity={0.55} luminanceThreshold={0.72} luminanceSmoothing={0.25} mipmapBlur />
                        </EffectComposer>
                      )}
                    </Canvas>
                  </SceneErrorBoundary>
                  <Overlay />
                  <LoadingOverlay loading={loading} room={loadingRoom} />
                </>
              )}
            </div>
          </PerformanceMonitor>
        </VoiceProvider>
      </SceneProvider>
    </MotionProvider>
  );
}

// --- Stili dinamici dei controlli touch (zoom, rotazione salottino) ---
const sofaBoxStyle = {
  position: 'absolute',
  right: '16px',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  pointerEvents: 'auto',
};

const dollyBoxStyle = {
  position: 'absolute',
  right: '18px',
  bottom: 'calc(120px + env(safe-area-inset-bottom))',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  pointerEvents: 'auto',
};

const dollyButtonStyle = {
  width: '48px',
  height: '48px',
  borderRadius: '50%',
  border: '1px solid rgba(242, 234, 217, 0.22)',
  background: 'rgba(12, 11, 10, 0.55)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  color: '#f2ead9',
  fontSize: '22px',
  lineHeight: 1,
  cursor: 'pointer',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05), 0 10px 30px rgba(0,0,0,0.35)',
};

export default App;
