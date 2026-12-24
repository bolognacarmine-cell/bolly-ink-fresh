import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, RoundedBox, Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import { createJapaneseRugTexture } from '../../textures/japaneseRug';
import { FALLBACK_PROJECTS } from '../../../../config/texturePreloadList';
import { useMotion } from '../../../../context/MotionContext';

// Click su un quadro: chiede all'overlay lo zoom/dettaglio a schermo intero
const openArtwork = (src, detail) => {
    if (detail) {
        window.dispatchEvent(new CustomEvent('bolly:open-artwork', { detail }));
        return;
    }
    const p = FALLBACK_PROJECTS.find((pr) => pr.front === src);
    window.dispatchEvent(new CustomEvent('bolly:open-artwork', {
        detail: p
            ? { src: p.front, title: p.title, description: p.description, video: p.video, poster: p.poster }
            : { src },
    }));
};

// Tre quadri sulla parete di fondo: samurai B/N verticale, maschere
// orizzontali e ritratto quadrato — cornici dedicate per mostrarli interi.
const STUDIO_ART = [
    {
        src: '/portfolio/studio-samurai-bn.webp',
        title: 'RONIN',
        description: 'Ronin in bianco e nero con katana, mano con cybersigil rosso in primo piano e timbro Bolly Ink in basso a sinistra. Flash di Christian, immagine intera in verticale.',
        x: -2.4,
        frame: [1.02, 1.28],
        mat: [0.90, 1.16],
        img: [0.78, 1.04],
    },
    {
        src: '/portfolio/studio-maschere.webp',
        title: 'MASCHERE',
        description: 'Due maschere giapponesi cornute con serpenti, nastri rossi e fiori di ciliegio. Flash a colori di Christian, immagine intera in orizzontale.',
        x: 0,
        frame: [1.8, 1.12],
        mat: [1.62, 0.964],
        img: [1.5, 0.844],
    },
    {
        src: '/portfolio/studio-lingua.webp',
        title: 'LINGUA',
        description: 'Ritratto realistico in bianco e nero: due volti vicini, uno con la lingua fuori. Immagine intera, formato quadrato.',
        x: 2.4,
        frame: [1.19, 1.19],
        mat: [1.07, 1.07],
        img: [0.95, 0.95],
    },
];

/**
 * StudioRoom — Studio tattoo professionale di Christian
 *
 * - Postazione centrale libera (in attesa dell'illustrazione scontornata)
 * - Carrello chirurgico in acciaio: macchinetta, alimentatore, ink caps, guanti
 * - Lampada articolata con luce calda sulla postazione
 * - Flash incorniciati, armadietto sterile, mensole forniture
 * - Sgabello operatore e bidone a pedale
 */

// Colori base
const C = {
    wall: '#3d3630',
    wallSide: '#38322d',
    floor: '#33302c',
    steel: '#b2b6ba',
    steelDark: '#7c8186',
    dark: '#1c1c22',
    pad: '#1b1b21',
    paper: '#eee7d9',
    brass: '#c9ab63',
    cream: '#e5ddcc',
};

// Braccio lampada precalcolato
const lampA = new THREE.Vector3(-2.35, 1.32, -4.4);
const lampB = new THREE.Vector3(-1.0, 1.46, -3.45);
const lampDir = lampB.clone().sub(lampA);
const lampLen = lampDir.length();
const lampMid = lampA.clone().add(lampB).multiplyScalar(0.5);
const lampQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    lampDir.clone().normalize()
);

/**
 * Geometria foglia (profilo a punta + curvatura e piega sulla nervatura).
 * Normalizzata: lunghezza 1, larghezza ~0.44.
 */
const LEAF_GEO = (() => {
    const shape = new THREE.Shape();
    const W = 0.22;
    shape.moveTo(0, 0);
    shape.bezierCurveTo(W * 0.9, 0.2, W * 0.72, 0.78, 0, 1);
    shape.bezierCurveTo(-W * 0.72, 0.78, -W * 0.9, 0.2, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        pos.setZ(i, 0.2 * y * y + Math.abs(x) * 0.5);
    }
    geo.computeVertexNormals();
    return geo;
})();

/**
 * Foglia dello studio: stelo sottile + lama inclinata verso l'esterno.
 */
const PlantLeaf = ({ angle, lean, height, scale, color }) => (
    <group rotation={[0, angle, 0]}>
        <group rotation={[0, 0, -lean]}>
            <mesh position={[0, height / 2, 0]}>
                <cylinderGeometry args={[0.007, 0.011, height, 6]} />
                <meshStandardMaterial color="#404b36" roughness={0.9} />
            </mesh>
            <group position={[0, height, 0]} rotation={[0, 0, -0.5]}>
                <mesh geometry={LEAF_GEO} scale={scale}>
                    <meshStandardMaterial color={color} roughness={0.68} side={THREE.DoubleSide} />
                </mesh>
            </group>
        </group>
    </group>
);

const PLANT_LEAVES = [
    { angle: 0.2, lean: 0.16, height: 0.5, scale: 0.95, color: '#3a5741' },
    { angle: 0.95, lean: 0.34, height: 0.58, scale: 1.05, color: '#446547' },
    { angle: 1.7, lean: 0.2, height: 0.46, scale: 0.88, color: '#34503b' },
    { angle: 2.45, lean: 0.36, height: 0.62, scale: 1.1, color: '#3d5c44' },
    { angle: 3.15, lean: 0.18, height: 0.54, scale: 0.98, color: '#385440' },
    { angle: 3.9, lean: 0.38, height: 0.44, scale: 0.82, color: '#456647' },
    { angle: 4.6, lean: 0.22, height: 0.6, scale: 1.02, color: '#344f3b' },
    { angle: 5.35, lean: 0.32, height: 0.5, scale: 0.9, color: '#3f5e44' },
    { angle: 6.05, lean: 0.12, height: 0.66, scale: 1.12, color: '#37523e' },
];

// Vapore della tazzina: texture procedurale morbida (nessun file esterno)
const createSteamTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    const blob = (x, y, rx, ry, alpha) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(255, 250, 240, ${alpha})`);
        g.addColorStop(0.45, `rgba(255, 248, 235, ${alpha * 0.42})`);
        g.addColorStop(1, 'rgba(255, 248, 235, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    };
    blob(64, 52, 36, 50, 0.5);
    blob(52, 98, 30, 56, 0.42);
    blob(76, 134, 27, 48, 0.32);
    blob(64, 164, 22, 28, 0.2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

const STEAM_PARTICLES = Array.from({ length: 14 }, (_, i) => ({
    phase: i / 14 + (i % 3) * 0.06,
    drift: (i % 2 ? 1 : -1) * (0.35 + (i % 4) * 0.2),
    swayFreq: 0.7 + (i % 3) * 0.18,
    speed: 0.15 + (i % 5) * 0.018,
    scale: 0.75 + (i % 4) * 0.12,
}));

// Fumo/calore che sale dalla tazza di caffè, animato in useFrame
const CoffeeSteam = ({ position = [0, 0, 0] }) => {
    const groupRef = useRef(null);
    const mouthRef = useRef();
    const steamTex = useMemo(() => createSteamTexture(), []);
    const { reduced } = useMotion();

    useFrame(({ clock }) => {
        const group = groupRef.current;
        if (!group) return;
        if (reduced) {
            // Modalità "riduci animazioni": vapore fermo e invisibile
            group.children.forEach((sprite) => { sprite.material.opacity = 0; });
            return;
        }
        const t = clock.elapsedTime;
        group.children.forEach((sprite, i) => {
            const p = STEAM_PARTICLES[i];
            if (!p) return;
            const life = (t * p.speed + p.phase) % 1;
            const y = 0.005 + life * 0.5;
            const sway = Math.sin(t * p.swayFreq + i * 1.7 + life * 5) * 0.075 * (0.25 + life);
            const zoff = Math.cos(t * 0.6 + p.drift + i) * 0.035 * life;
            sprite.position.set(sway + p.drift * 0.045 * life, y, zoff);
            const base = (0.075 + life * 0.18) * p.scale;
            sprite.scale.set(base * 0.85, base * 1.35, 1);
            const fadeIn = Math.min(1, life / 0.16);
            const fadeOut = Math.min(1, (1 - life) / 0.5);
            sprite.material.opacity = 0.42 * fadeIn * fadeOut;
            sprite.material.rotation = Math.sin(t * 0.4 + i) * 0.14;
        });
    });

    

    // Bocca animata di Christian: dondolo lento
    const mouth = mouthRef.current
    if (mouth) {
        const open = Math.sin(clock.elapsedTime * 2.5) * 0.3 + 0.7
        mouth.scale.y = 0.1 + open * 0.8
        mouth.visible = open > 0.1
    }

    return (
        <group ref={groupRef} position={position}>
            {STEAM_PARTICLES.map((_, i) => (
                <sprite key={`steam${i}`} scale={[0.06, 0.09, 1]}>
                    <spriteMaterial
                        map={steamTex}
                        color="#fff4e2"
                        transparent
                        opacity={0}
                        depthWrite={false}
                        toneMapped={false}
                    />
                </sprite>
            ))}
        </group>
    );
};

// Schermo del laptop: interfaccia studio con enso e palette inchiostri
const createLaptopScreenTexture = () => {
    const W = 512;
    const H = 256;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0c141a');
    bg.addColorStop(0.55, '#101d26');
    bg.addColorStop(1, '#0a1016');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // griglia sottile
    ctx.strokeStyle = 'rgba(201,163,92,0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // header
    ctx.fillStyle = '#c9a35c';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('BOLLY INK', 22, 30);
    ctx.fillStyle = 'rgba(242,234,217,0.42)';
    ctx.font = '9px sans-serif';
    ctx.fillText('STUDIO WORKSTATION · 14:30', 22, 46);
    ctx.fillStyle = 'rgba(201,163,92,0.35)';
    ctx.fillRect(22, 56, W - 44, 1);

    // pannello sessioni
    ctx.fillStyle = 'rgba(242,234,217,0.09)';
    ctx.beginPath(); ctx.roundRect(22, 74, 188, 136, 8); ctx.fill();
    ctx.fillStyle = 'rgba(242,234,217,0.55)';
    ctx.font = '9px sans-serif';
    ctx.fillText('SESSIONI DI OGGI', 36, 94);
    const rows = [
        ['10:00', 'Linework · braccio', '#c9a35c'],
        ['13:15', 'Realismo · schiena', '#8fb4c7'],
        ['16:45', 'Giapponese · gamba', '#c47a6b'],
        ['19:00', 'Consulenza', '#7fae8e'],
    ];
    rows.forEach(([time, label, color], i) => {
        const y = 114 + i * 23;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(38, y - 3, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(242,234,217,0.82)';
        ctx.font = '10px sans-serif';
        ctx.fillText(time, 50, y);
        ctx.fillStyle = 'rgba(242,234,217,0.45)';
        ctx.font = '9px sans-serif';
        ctx.fillText(label, 86, y);
    });

    // enso / progetto tattoo
    const cx = 380;
    const cy = 135;
    ctx.fillStyle = 'rgba(242,234,217,0.04)';
    ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.fill();
    const enso = ctx.createLinearGradient(cx - 70, cy - 70, cx + 70, cy + 70);
    enso.addColorStop(0, '#e6c584');
    enso.addColorStop(0.55, '#c9a35c');
    enso.addColorStop(1, 'rgba(201,163,92,0.25)');
    ctx.strokeStyle = enso;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 54, 0.35, Math.PI * 1.88);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(242,234,217,0.5)';
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 2, 34, 0.9, 4.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(242,234,217,0.5)';
    ctx.font = '9px sans-serif';
    ctx.fillText('PROGETTO IN CORSO', cx - 46, 228);

    // palette inchiostri
    ['#101013', '#6f1d2b', '#2f5d7c', '#3e5c4b', '#c9a35c', '#6b3f6e'].forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(240 + i * 20, 210, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(242,234,217,0.18)';
        ctx.lineWidth = 1;
        ctx.stroke();
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
};

// Tastiera + trackpad del laptop, disegnati su canvas
const createKeyboardTexture = () => {
    const W = 512;
    const H = 352;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1a1b21';
    ctx.fillRect(0, 0, W, H);

    const cols = 14;
    const rows = 5;
    const margin = 22;
    const gap = 5;
    const keyW = (W - margin * 2 - gap * (cols - 1)) / cols;
    const keyH = 23;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const x = margin + c * (keyW + gap);
            const y = 18 + r * (keyH + gap);
            // barra spaziatrice
            if (r === 4 && c >= 4 && c <= 9) {
                if (c !== 4) continue;
                ctx.fillStyle = '#2a2c34';
                ctx.beginPath(); ctx.roundRect(x, y, keyW * 6 + gap * 5, keyH, 4); ctx.fill();
                continue;
            }
            ctx.fillStyle = r === 0 ? '#24262d' : '#2a2c34';
            ctx.beginPath(); ctx.roundRect(x, y, keyW, keyH, 4); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            ctx.fillRect(x + 2, y + 2, keyW - 4, 2);
        }
    }
    // trackpad
    ctx.fillStyle = '#15161b';
    ctx.beginPath(); ctx.roundRect(150, 179, 212, 148, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(242,234,217,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
};

// Cavo della macchinetta verso l'alimentatore sul carrello
const TROLLEY_CABLE_GEO = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.18, -0.12, -0.02),
        new THREE.Vector3(-0.33, -0.1, -0.07),
        new THREE.Vector3(-0.14, -0.06, -0.17),
        new THREE.Vector3(0.12, -0.08, -0.17),
        new THREE.Vector3(0.22, -0.11, -0.14),
    ]),
    36,
    0.007,
    6,
    false
);

const INK_COLORS = ['#15151a', '#7a1f2c', '#2f5d7c', '#3e5c4b', '#c9a35c', '#5f3b6b'];

const StudioRoom = () => {
    // Quadri in cornice sulla parete di fondo (STUDIO_ART qui sopra)
    const flashTex = useTexture(STUDIO_ART.map((a) => a.src));
    flashTex.forEach((t) => { if (t) t.colorSpace = THREE.SRGBColorSpace; });

    // Illustrazione scontornata: Christian che tatua la cliente sul lettino
    const tattooTex = useTexture('/christian-tattoo-color1.webp');
    tattooTex.colorSpace = THREE.SRGBColorSpace;

    // Tappeto in stile giapponese sotto la postazione (variante a onde)
    const matTex = useMemo(() => createJapaneseRugTexture({ width: 768, height: 672, variant: 'seigaiha' }), []);
    // Schermo e tastiera del laptop (texture procedurali)
    const laptopTex = useMemo(() => createLaptopScreenTexture(), []);
    const keyboardTex = useMemo(() => createKeyboardTexture(), []);

    return (
        <group>
            {/* ================= STRUTTURA ================= */}
            <mesh position={[0, -1.25, -2.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[11, 12]} />
                <meshStandardMaterial color={C.floor} roughness={0.95} />
            </mesh>

            {/* Tappeto in stile giapponese sotto la postazione */}
            <mesh position={[-0.7, -1.238, -3.1]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[4.9, 4.3]} />
                <meshStandardMaterial map={matTex} roughness={0.95} />
            </mesh>

            <mesh position={[0, 3.4, -2.5]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[11, 12]} />
                <meshStandardMaterial color="#141210" />
            </mesh>

            {/* Parete di fondo */}
            <mesh position={[0, 1.1, -8.5]}>
                <planeGeometry args={[11, 9.4]} />
                <meshStandardMaterial color={C.wall} roughness={0.95} />
            </mesh>

            {/* Pareti laterali */}
            <mesh position={[-5.5, 1.1, -2.5]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[12, 9.4]} />
                <meshStandardMaterial color={C.wallSide} roughness={0.95} />
            </mesh>
            <mesh position={[5.5, 1.1, -2.5]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[12, 9.4]} />
                <meshStandardMaterial color={C.wallSide} roughness={0.95} />
            </mesh>

            {/* Battiscopa */}
            <mesh position={[0, -1.16, -8.47]}>
                <boxGeometry args={[11, 0.18, 0.05]} />
                <meshStandardMaterial color="#211d1a" roughness={0.8} />
            </mesh>
            <mesh position={[-5.47, -1.16, -2.5]}>
                <boxGeometry args={[0.05, 0.18, 12]} />
                <meshStandardMaterial color="#211d1a" roughness={0.8} />
            </mesh>
            <mesh position={[5.47, -1.16, -2.5]}>
                <boxGeometry args={[0.05, 0.18, 12]} />
                <meshStandardMaterial color="#211d1a" roughness={0.8} />
            </mesh>

            {/* ================= QUADRI IN CORNICE (parete di fondo) ================= */}
            {STUDIO_ART.map((art, i) => (
                <group
                    key={`studio-art${i}`}
                    position={[art.x, 1.45, -8.42]}
                    onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); openArtwork(art.src, art); } }}
                    onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                    onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                >
                    <RoundedBox args={[art.frame[0], art.frame[1], 0.07]} radius={0.01} smoothness={3}>
                        <meshStandardMaterial color="#111116" metalness={0.3} roughness={0.5} />
                    </RoundedBox>
                    <mesh position={[0, 0, 0.04]}>
                        <planeGeometry args={art.mat} />
                        <meshStandardMaterial color={C.cream} roughness={0.9} />
                    </mesh>
                    <mesh position={[0, 0, 0.045]}>
                        <planeGeometry args={art.img} />
                        <meshBasicMaterial map={flashTex[i]} toneMapped={false} />
                    </mesh>
                    {/* Targhetta in ottone */}
                    <mesh position={[0, -art.frame[1] / 2 + 0.07, 0.045]}>
                        <boxGeometry args={[0.3, 0.025, 0.008]} />
                        <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.25} />
                    </mesh>
                </group>
            ))}

            {/* Insegna studio */}
            <Billboard position={[0, 2.75, -8.35]}>
                <Html center distanceFactor={8} occlude={false}>
                    <div style={signWrap}>
                        <span style={signKicker}>Bolly Ink</span>
                        <span style={signMain}>Private Studio</span>
                    </div>
                </Html>
            </Billboard>

            {/* ================= CARRELLO CHIRURGICO ================= */}
            <group position={[1.5, 0, -3.2]}>
                {/* Piano superiore e inferiore */}
                <RoundedBox position={[0, -0.18, 0]} args={[0.8, 0.05, 0.55]} radius={0.012} smoothness={3}>
                    <meshStandardMaterial color={C.steel} metalness={0.85} roughness={0.3} />
                </RoundedBox>
                <RoundedBox position={[0, -0.8, 0]} args={[0.8, 0.04, 0.55]} radius={0.01} smoothness={3}>
                    <meshStandardMaterial color={C.steel} metalness={0.85} roughness={0.35} />
                </RoundedBox>

                {/* Montanti */}
                {[[-0.34, -0.22], [0.34, -0.22], [-0.34, 0.22], [0.34, 0.22]].map(([x, z], i) => (
                    <mesh key={`post${i}`} position={[x, -0.68, z]}>
                        <cylinderGeometry args={[0.018, 0.018, 1.0, 10]} />
                        <meshStandardMaterial color={C.steel} metalness={0.85} roughness={0.3} />
                    </mesh>
                ))}
                {[[-0.34, -0.22], [0.34, -0.22], [-0.34, 0.22], [0.34, 0.22]].map(([x, z], i) => (
                    <mesh key={`cw${i}`} position={[x, -1.235, z]}>
                        <sphereGeometry args={[0.04, 10, 8]} />
                        <meshStandardMaterial color="#131316" roughness={0.6} />
                    </mesh>
                ))}

                {/* Vassoio */}
                <RoundedBox position={[0, -0.14, 0.02]} args={[0.52, 0.03, 0.34]} radius={0.01} smoothness={3}>
                    <meshStandardMaterial color="#cdd1d4" metalness={0.9} roughness={0.25} />
                </RoundedBox>

                {/* Macchinetta */}
                <group position={[-0.02, -0.1, 0.02]}>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.04, 0.045, 0.36, 20]} />
                        <meshStandardMaterial color="#2b2d33" metalness={0.8} roughness={0.3} />
                    </mesh>
                    <mesh position={[0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.047, 0.047, 0.12, 20]} />
                        <meshStandardMaterial color="#17171b" roughness={0.9} />
                    </mesh>
                    <mesh position={[0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.02, 0.034, 0.04, 16]} />
                        <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.2} />
                    </mesh>
                    <mesh position={[0.29, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.007, 0.012, 0.1, 10]} />
                        <meshStandardMaterial color="#d8c48f" metalness={0.95} roughness={0.15} />
                    </mesh>
                    <mesh position={[-0.19, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.042, 0.042, 0.03, 16]} />
                        <meshStandardMaterial color="#1b1b20" metalness={0.7} roughness={0.35} />
                    </mesh>
                </group>

                {/* Alimentatore */}
                <RoundedBox position={[0.24, -0.1, -0.14]} args={[0.2, 0.1, 0.15]} radius={0.015} smoothness={3}>
                    <meshStandardMaterial color="#17171d" roughness={0.5} />
                </RoundedBox>
                <mesh position={[0.24, -0.049, -0.14]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.14, 0.09]} />
                    <meshStandardMaterial color="#0b1c26" emissive="#2f7f9f" emissiveIntensity={0.7} />
                </mesh>

                {/* Ink caps con inchiostro colorato */}
                {[
                    [-0.16, 0.17, '#16161b'],
                    [-0.08, 0.19, '#7a1f2c'],
                    [0.0, 0.17, '#2f5d7c'],
                    [0.08, 0.19, '#c9a35c'],
                ].map(([x, z, color], i) => (
                    <group key={`cap${i}`} position={[x, -0.101, z]}>
                        <mesh>
                            <cylinderGeometry args={[0.026, 0.02, 0.045, 16]} />
                            <meshStandardMaterial color="#111115" roughness={0.35} />
                        </mesh>
                        <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <circleGeometry args={[0.021, 16]} />
                            <meshStandardMaterial color={color} roughness={0.22} metalness={0.1} />
                        </mesh>
                        <mesh position={[0, 0.023, 0]}>
                            <torusGeometry args={[0.024, 0.003, 6, 18]} />
                            <meshStandardMaterial color="#2a2a30" roughness={0.4} metalness={0.4} />
                        </mesh>
                    </group>
                ))}

                {/* Scatola guanti con apertura e guanti bianchi */}
                <group position={[-0.28, -0.125, 0.17]}>
                    <RoundedBox args={[0.17, 0.05, 0.13]} radius={0.01} smoothness={3}>
                        <meshStandardMaterial color="#3d6f9e" roughness={0.6} />
                    </RoundedBox>
                    <mesh position={[0, 0.0265, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.62, 1]}>
                        <circleGeometry args={[0.045, 20]} />
                        <meshStandardMaterial color="#c9d9e5" roughness={0.85} />
                    </mesh>
                    <RoundedBox position={[0.012, 0.036, -0.004]} args={[0.045, 0.012, 0.03]} radius={0.008} smoothness={3}>
                        <meshStandardMaterial color="#eef4f8" roughness={0.75} />
                    </RoundedBox>
                    <RoundedBox position={[-0.02, 0.034, 0.012]} rotation={[0, 0.5, 0]} args={[0.04, 0.01, 0.026]} radius={0.007} smoothness={3}>
                        <meshStandardMaterial color="#f3f7fa" roughness={0.75} />
                    </RoundedBox>
                </group>

                {/* Cavo macchinetta → alimentatore */}
                <mesh geometry={TROLLEY_CABLE_GEO}>
                    <meshStandardMaterial color="#16161a" roughness={0.7} metalness={0.1} />
                </mesh>

                {/* Spray disinfettante */}
                <group position={[0.33, -0.06, -0.2]}>
                    <mesh>
                        <cylinderGeometry args={[0.04, 0.045, 0.14, 16]} />
                        <meshStandardMaterial color="#dfe3e6" roughness={0.5} />
                    </mesh>
                    <mesh position={[0, 0.1, 0]}>
                        <cylinderGeometry args={[0.018, 0.022, 0.05, 12]} />
                        <meshStandardMaterial color="#1f1f24" roughness={0.6} />
                    </mesh>
                    <mesh position={[0.025, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <boxGeometry args={[0.05, 0.012, 0.02]} />
                        <meshStandardMaterial color="#1f1f24" roughness={0.6} />
                    </mesh>
                </group>

                {/* Rotolo carta sul ripiano inferiore con perno e anima */}
                <group position={[-0.1, -0.71, 0.14]}>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.07, 0.07, 0.28, 24]} />
                        <meshStandardMaterial color={C.paper} roughness={0.95} />
                    </mesh>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.022, 0.022, 0.295, 16]} />
                        <meshStandardMaterial color="#4b3828" roughness={0.8} />
                    </mesh>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.006, 0.006, 0.44, 8]} />
                        <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.25} />
                    </mesh>
                </group>

                {/* Scatole forniture con etichette */}
                <group position={[0.18, -0.72, -0.1]}>
                    <RoundedBox args={[0.3, 0.12, 0.24]} radius={0.012} smoothness={3}>
                        <meshStandardMaterial color="#d8d1c2" roughness={0.9} />
                    </RoundedBox>
                    <mesh position={[0, 0, 0.121]}>
                        <planeGeometry args={[0.17, 0.045]} />
                        <meshStandardMaterial color="#8a6a35" roughness={0.7} />
                    </mesh>
                </group>
                <group position={[0.18, -0.6, -0.1]}>
                    <RoundedBox args={[0.26, 0.1, 0.2]} radius={0.012} smoothness={3}>
                        <meshStandardMaterial color="#b9b2a4" roughness={0.9} />
                    </RoundedBox>
                    <mesh position={[0, 0, 0.101]}>
                        <planeGeometry args={[0.14, 0.036]} />
                        <meshStandardMaterial color="#3d4f5c" roughness={0.7} />
                    </mesh>
                </group>
            </group>

            {/* ================= LAMPADA ARTICOLATA ================= */}
            <group>
                <mesh position={[-2.35, -1.235, -4.4]}>
                    <cylinderGeometry args={[0.18, 0.19, 0.035, 24]} />
                    <meshStandardMaterial color="#1c1c22" metalness={0.5} roughness={0.5} />
                </mesh>
                <mesh position={[-2.35, 0.05, -4.4]}>
                    <cylinderGeometry args={[0.022, 0.026, 2.56, 12]} />
                    <meshStandardMaterial color="#2b2a30" metalness={0.6} roughness={0.4} />
                </mesh>
                <mesh position={lampMid.toArray()} quaternion={lampQuat}>
                    <cylinderGeometry args={[0.018, 0.018, lampLen, 10]} />
                    <meshStandardMaterial color="#2b2a30" metalness={0.6} roughness={0.4} />
                </mesh>
                <group position={lampB.toArray()}>
                    <mesh position={[0, -0.12, 0]}>
                        <coneGeometry args={[0.19, 0.24, 24, 1, true]} />
                        <meshStandardMaterial color="#2b2a30" metalness={0.5} roughness={0.45} side={THREE.DoubleSide} />
                    </mesh>
                    <mesh position={[0, -0.2, 0]}>
                        <sphereGeometry args={[0.05, 12, 12]} />
                        <meshStandardMaterial color="#ffe6b8" emissive="#ffd9a0" emissiveIntensity={1.8} />
                    </mesh>
                    <pointLight position={[0, -0.28, 0]} intensity={24} color="#ffd9a0" distance={5} decay={2} />
                </group>
            </group>

            {/* ================= ARMADIETTO STERILE (sinistra) ================= */}
            <group position={[-5.18, 0, -5.2]} rotation={[0, Math.PI / 2, 0]}>
                {/* Guscio aperto sul davanti: pannelli in metallo verniciato */}
                <RoundedBox position={[0, 0.1, -0.225]} args={[1.5, 1.9, 0.06]} radius={0.02} smoothness={3}>
                    <meshStandardMaterial color="#1b1c22" metalness={0.4} roughness={0.45} />
                </RoundedBox>
                {[-0.735, 0.735].map((x) => (
                    <mesh key={`side${x}`} position={[x, 0.1, 0]}>
                        <boxGeometry args={[0.04, 1.9, 0.48]} />
                        <meshStandardMaterial color="#1f2027" metalness={0.45} roughness={0.42} />
                    </mesh>
                ))}
                {[-0.825, 1.025].map((y) => (
                    <mesh key={`cap${y}`} position={[0, y, 0]}>
                        <boxGeometry args={[1.5, 0.04, 0.48]} />
                        <meshStandardMaterial color="#1f2027" metalness={0.45} roughness={0.42} />
                    </mesh>
                ))}
                {/* Fondo interno scuro */}
                <mesh position={[0, 0.1, -0.19]}>
                    <planeGeometry args={[1.42, 1.78]} />
                    <meshStandardMaterial color="#0c0e13" roughness={0.95} />
                </mesh>
                {/* Ripiani in acciaio */}
                {[-0.45, 0.15, 0.72].map((y, i) => (
                    <group key={`shelf${i}`} position={[0, y, 0.03]}>
                        <mesh>
                            <boxGeometry args={[1.42, 0.022, 0.42]} />
                            <meshStandardMaterial color="#3a3d45" metalness={0.6} roughness={0.32} />
                        </mesh>
                        <mesh position={[0, 0.013, 0.2]}>
                            <boxGeometry args={[1.42, 0.026, 0.012]} />
                            <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.25} />
                        </mesh>
                    </group>
                ))}
                {/* Asciugamani piegati sul ripiano alto */}
                {[0, 1, 2].map((i) => (
                    <RoundedBox key={`towel${i}`} position={[-0.44, 0.762 + i * 0.052, 0.05]} args={[0.34, 0.048, 0.26]} radius={0.02} smoothness={3}>
                        <meshStandardMaterial color={i % 2 ? '#d6cdbc' : '#e8e0d1'} roughness={0.95} />
                    </RoundedBox>
                ))}
                {/* Vasetto e scatola medicazione sul ripiano alto */}
                <group position={[-0.02, 0.731, 0.05]}>
                    <mesh position={[0, 0.075, 0]}>
                        <cylinderGeometry args={[0.05, 0.048, 0.15, 20]} />
                        <meshStandardMaterial color="#dfe5e8" roughness={0.35} metalness={0.05} />
                    </mesh>
                    <mesh position={[0, 0.16, 0]}>
                        <cylinderGeometry args={[0.035, 0.038, 0.025, 16]} />
                        <meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.3} />
                    </mesh>
                </group>
                <group position={[0.36, 0.731, 0.05]}>
                    <RoundedBox position={[0, 0.07, 0]} args={[0.3, 0.14, 0.22]} radius={0.012} smoothness={3}>
                        <meshStandardMaterial color="#e4dfd4" roughness={0.85} />
                    </RoundedBox>
                    <mesh position={[0, 0.07, 0.112]}>
                        <boxGeometry args={[0.1, 0.05, 0.004]} />
                        <meshStandardMaterial color="#8f2d2d" roughness={0.6} />
                    </mesh>
                    <mesh position={[0, 0.07, 0.114]}>
                        <boxGeometry args={[0.06, 0.012, 0.002]} />
                        <meshStandardMaterial color="#f0e8d8" roughness={0.7} />
                    </mesh>
                </group>
                {/* Boccette inchiostro colorato sul ripiano centrale */}
                {INK_COLORS.map((color, i) => (
                    <group key={`cab-ink${i}`} position={[-0.5 + i * 0.2, 0.161, 0.06]}>
                        <mesh position={[0, 0.065, 0]}>
                            <cylinderGeometry args={[0.042, 0.042, 0.13, 18]} />
                            <meshStandardMaterial color="#1a1b20" roughness={0.35} />
                        </mesh>
                        <mesh position={[0, 0.036, 0]}>
                            <cylinderGeometry args={[0.032, 0.032, 0.068, 16]} />
                            <meshStandardMaterial color={color} roughness={0.22} />
                        </mesh>
                        <mesh position={[0, 0.062, 0]}>
                            <cylinderGeometry args={[0.043, 0.043, 0.036, 18]} />
                            <meshStandardMaterial color="#e9e1d2" roughness={0.8} />
                        </mesh>
                        <mesh position={[0, 0.142, 0]}>
                            <cylinderGeometry args={[0.027, 0.029, 0.03, 16]} />
                            <meshStandardMaterial color="#111115" roughness={0.4} />
                        </mesh>
                    </group>
                ))}
                {/* Materiali sul ripiano basso */}
                <group position={[-0.4, -0.439, 0.05]}>
                    <RoundedBox position={[0, 0.065, 0]} args={[0.3, 0.12, 0.24]} radius={0.012} smoothness={3}>
                        <meshStandardMaterial color="#d8d1c2" roughness={0.9} />
                    </RoundedBox>
                    <RoundedBox position={[0.02, 0.16, 0]} args={[0.25, 0.07, 0.2]} radius={0.012} smoothness={3}>
                        <meshStandardMaterial color="#a8b4bc" roughness={0.85} />
                    </RoundedBox>
                    <mesh position={[0, 0.065, 0.121]}>
                        <boxGeometry args={[0.12, 0.04, 0.003]} />
                        <meshStandardMaterial color="#8a6a35" roughness={0.7} />
                    </mesh>
                </group>
                <group position={[0.12, -0.439, 0.05]}>
                    <RoundedBox position={[0, 0.045, 0]} args={[0.2, 0.08, 0.16]} radius={0.012} smoothness={3}>
                        <meshStandardMaterial color="#3d6f9e" roughness={0.6} />
                    </RoundedBox>
                    <mesh position={[0, 0.045, 0.082]}>
                        <planeGeometry args={[0.1, 0.03]} />
                        <meshStandardMaterial color="#e8eef4" roughness={0.8} />
                    </mesh>
                </group>
                {[-0.14, 0.04].map((x, i) => (
                    <mesh key={`jar${i}`} position={[0.4 + x, -0.439 + 0.075, 0.05]}>
                        <cylinderGeometry args={[0.045, 0.045, 0.15, 18]} />
                        <meshStandardMaterial color={i ? '#9aa3a8' : '#dfe5e8'} roughness={0.4} metalness={0.1} />
                    </mesh>
                ))}
                {/* Striscia luminosa interna */}
                <mesh position={[0, 0.955, 0.06]}>
                    <boxGeometry args={[1.2, 0.016, 0.04]} />
                    <meshStandardMaterial color="#dff2fa" emissive="#cfe6f0" emissiveIntensity={1.6} />
                </mesh>
                {/* Vetro della porta */}
                <mesh position={[0, 0.1, 0.248]}>
                    <planeGeometry args={[1.36, 1.78]} />
                    <meshStandardMaterial
                        color="#d9eef4"
                        metalness={0.1}
                        roughness={0.06}
                        transparent
                        opacity={0.09}
                        depthWrite={false}
                    />
                </mesh>
                {/* Telaio in ottone della porta a vetri */}
                {[-0.7, 0.7].map((x) => (
                    <mesh key={`frame-v${x}`} position={[x, 0.1, 0.255]}>
                        <boxGeometry args={[0.04, 1.86, 0.035]} />
                        <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.28} />
                    </mesh>
                ))}
                {[-0.83, 1.03].map((y) => (
                    <mesh key={`frame-h${y}`} position={[0, y, 0.255]}>
                        <boxGeometry args={[1.44, 0.04, 0.035]} />
                        <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.28} />
                    </mesh>
                ))}
                {/* Cerniere */}
                {[-0.5, 0.7].map((y) => (
                    <mesh key={`hinge${y}`} position={[-0.715, y, 0.262]}>
                        <cylinderGeometry args={[0.015, 0.015, 0.13, 10]} />
                        <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.22} />
                    </mesh>
                ))}
                {/* Maniglia verticale */}
                <mesh position={[0.61, 0.1, 0.3]}>
                    <boxGeometry args={[0.028, 0.44, 0.028]} />
                    <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.22} />
                </mesh>
                {[0.32, -0.12].map((y) => (
                    <mesh key={`handle${y}`} position={[0.61, y, 0.282]}>
                        <boxGeometry args={[0.028, 0.03, 0.06]} />
                        <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.22} />
                    </mesh>
                ))}
                <pointLight position={[0, 1.4, 0.3]} intensity={5} color="#cfe6f0" distance={2.2} />
            </group>

            {/* ================= MENSOLA FORNITURE (destra) ================= */}
            <group position={[5.2, 0, -4.6]} rotation={[0, -Math.PI / 2, 0]}>
                {[1.05, 0.55].map((y, i) => (
                    <RoundedBox key={`plank${i}`} position={[0, y, 0]} args={[1.9, 0.05, 0.32]} radius={0.008} smoothness={3}>
                        <meshStandardMaterial color="#3a2d23" roughness={0.75} />
                    </RoundedBox>
                ))}
                {/* Staffe */}
                {[-0.7, 0, 0.7].map((x, i) => (
                    <group key={`br${i}`}>
                        <mesh position={[x, 0.8, -0.12]}>
                            <boxGeometry args={[0.03, 0.5, 0.03]} />
                            <meshStandardMaterial color="#1d1d22" metalness={0.5} roughness={0.5} />
                        </mesh>
                        <mesh position={[x, 0.3, -0.12]}>
                            <boxGeometry args={[0.03, 0.5, 0.03]} />
                            <meshStandardMaterial color="#1d1d22" metalness={0.5} roughness={0.5} />
                        </mesh>
                    </group>
                ))}
                {/* Boccette inchiostro con liquido colorato ed etichetta */}
                {[-0.7, -0.45, -0.2, 0.05, 0.3, 0.55].map((x, i) => (
                    <group key={`ink${i}`} position={[x, 1.075, 0]}>
                        <mesh position={[0, 0.068, 0]}>
                            <cylinderGeometry args={[0.045, 0.045, 0.135, 18]} />
                            <meshStandardMaterial color="#17181d" roughness={0.32} metalness={0.05} />
                        </mesh>
                        <mesh position={[0, 0.038, 0]}>
                            <cylinderGeometry args={[0.034, 0.034, 0.07, 16]} />
                            <meshStandardMaterial color={INK_COLORS[i % INK_COLORS.length]} roughness={0.22} />
                        </mesh>
                        <mesh position={[0, 0.07, 0]}>
                            <cylinderGeometry args={[0.046, 0.046, 0.042, 18]} />
                            <meshStandardMaterial color="#e9e1d2" roughness={0.8} />
                        </mesh>
                        <mesh position={[0, 0.155, 0]}>
                            <cylinderGeometry args={[0.03, 0.032, 0.035, 16]} />
                            <meshStandardMaterial color="#111115" roughness={0.38} />
                        </mesh>
                        <mesh position={[0, 0.176, 0]}>
                            <cylinderGeometry args={[0.024, 0.024, 0.008, 16]} />
                            <meshStandardMaterial color={INK_COLORS[i % INK_COLORS.length]} roughness={0.3} />
                        </mesh>
                    </group>
                ))}
                {/* Scatole sul ripiano basso con etichette */}
                {[-0.55, -0.1, 0.4].map((x, i) => (
                    <group key={`box${i}`} position={[x, 0.64, 0]}>
                        <RoundedBox args={[0.34, 0.14, 0.24]} radius={0.01} smoothness={3}>
                            <meshStandardMaterial color={i % 2 ? '#cfc8b8' : '#8e969c'} roughness={0.85} />
                        </RoundedBox>
                        <mesh position={[0, 0, 0.121]}>
                            <planeGeometry args={[0.16, 0.045]} />
                            <meshStandardMaterial color={i % 2 ? '#8a6a35' : '#f0e8d8'} roughness={0.7} />
                        </mesh>
                    </group>
                ))}
            </group>

            {/* ================= SGABELLO OPERATORE ================= */}
            <group position={[1.05, 0, -1.75]}>
                <mesh position={[0, -1.235, 0]}>
                    <cylinderGeometry args={[0.2, 0.21, 0.03, 20]} />
                    <meshStandardMaterial color="#1c1c22" metalness={0.5} roughness={0.5} />
                </mesh>
                <mesh position={[0, -0.94, 0]}>
                    <cylinderGeometry args={[0.026, 0.03, 0.56, 12]} />
                    <meshStandardMaterial color={C.steelDark} metalness={0.8} roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.65, 0]}>
                    <cylinderGeometry args={[0.17, 0.17, 0.07, 20]} />
                    <meshStandardMaterial color={C.pad} roughness={0.75} />
                </mesh>
                <mesh position={[0, -0.69, 0]}>
                    <cylinderGeometry args={[0.175, 0.175, 0.012, 20]} />
                    <meshStandardMaterial color={C.brass} metalness={0.7} roughness={0.35} />
                </mesh>
                {/* Schienale */}
                <mesh position={[0, -0.55, 0.17]}>
                    <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
                    <meshStandardMaterial color={C.steelDark} metalness={0.8} roughness={0.3} />
                </mesh>
                <RoundedBox position={[0, -0.44, 0.17]} rotation={[-0.12, 0, 0]} args={[0.24, 0.16, 0.04]} radius={0.02} smoothness={3}>
                    <meshStandardMaterial color={C.pad} roughness={0.75} />
                </RoundedBox>
            </group>

            {/* ============ CHRISTIAN CHE TATUA (illustrazione scontornata) ============ */}
            <mesh position={[-0.75, 0.23, -3.3]}>
                <planeGeometry args={[2.32, 2.9]} />
                <meshBasicMaterial
                    map={tattooTex}
                    transparent
                    alphaTest={0.02}
                    toneMapped={false}
                    side={THREE.DoubleSide}
                />
            </mesh>

            {/* ================= POLTRONA DESIGN ================= */}
            <group position={[4.15, 0, -1.9]} rotation={[0, Math.PI / 2, 0]}>
                {/* Telaio seduta in noce */}
                <RoundedBox position={[0, -0.73, 0.015]} args={[0.66, 0.07, 0.6]} radius={0.02} smoothness={3}>
                    <meshStandardMaterial color="#3a2d23" roughness={0.65} />
                </RoundedBox>
                {/* Cuscino seduta in pelle */}
                <RoundedBox position={[0, -0.63, 0.03]} args={[0.62, 0.13, 0.54]} radius={0.045} smoothness={4}>
                    <meshStandardMaterial color="#6b4e37" roughness={0.62} />
                </RoundedBox>
                {/* Schienale: conchiglia in noce + cuscino */}
                <group position={[0, -0.26, -0.27]} rotation={[-0.16, 0, 0]}>
                    <RoundedBox position={[0, 0, -0.045]} args={[0.66, 0.54, 0.05]} radius={0.02} smoothness={3}>
                        <meshStandardMaterial color="#3a2d23" roughness={0.65} />
                    </RoundedBox>
                    <RoundedBox position={[0, 0, 0.012]} args={[0.6, 0.48, 0.1]} radius={0.04} smoothness={4}>
                        <meshStandardMaterial color="#6b4e37" roughness={0.62} />
                    </RoundedBox>
                </group>
                {/* Cuscino lombare */}
                <RoundedBox position={[0, -0.44, -0.16]} rotation={[-0.2, 0, 0]} args={[0.36, 0.15, 0.08]} radius={0.035} smoothness={4}>
                    <meshStandardMaterial color="#d8cbb4" roughness={0.9} />
                </RoundedBox>
                {/* Braccioli sottili in noce */}
                {[-1, 1].map((s, i) => (
                    <group key={`armrest-${i}`}>
                        <RoundedBox position={[s * 0.33, -0.46, 0.02]} args={[0.045, 0.035, 0.5]} radius={0.014} smoothness={3}>
                            <meshStandardMaterial color="#3a2d23" roughness={0.6} />
                        </RoundedBox>
                        <mesh position={[s * 0.33, -0.585, 0.22]}>
                            <cylinderGeometry args={[0.011, 0.011, 0.22, 10]} />
                            <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} />
                        </mesh>
                        <mesh position={[s * 0.33, -0.585, -0.18]}>
                            <cylinderGeometry args={[0.011, 0.011, 0.22, 10]} />
                            <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} />
                        </mesh>
                    </group>
                ))}
                {/* Gambe affusolate in ottone leggermente svasate */}
                {[[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]].map(([x, z], i) => (
                    <mesh key={`chairleg-${i}`} position={[x * 1.12, -0.99, z * 1.12]} rotation={[z * 0.22, 0, -x * 0.22]}>
                        <cylinderGeometry args={[0.012, 0.02, 0.52, 10]} />
                        <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.32} />
                    </mesh>
                ))}
            </group>

            {/* ================= SCRIVANIA DA LAVORO ================= */}
            <group position={[5.02, 0, -1.9]} rotation={[0, -Math.PI / 2, 0]}>
                {/* Piano in legno */}
                <RoundedBox position={[0, -0.5, 0]} args={[1.7, 0.055, 0.72]} radius={0.012} smoothness={3}>
                    <meshStandardMaterial color="#443528" roughness={0.65} />
                </RoundedBox>
                {/* Struttura in acciaio */}
                {[[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]].map(([x, z], i) => (
                    <mesh key={`desk-leg${i}`} position={[x, -0.89, z]}>
                        <boxGeometry args={[0.035, 0.72, 0.035]} />
                        <meshStandardMaterial color={C.dark} metalness={0.6} roughness={0.4} />
                    </mesh>
                ))}
                <mesh position={[0, -1.15, 0.3]}>
                    <boxGeometry args={[1.56, 0.03, 0.03]} />
                    <meshStandardMaterial color={C.dark} metalness={0.6} roughness={0.4} />
                </mesh>
                <mesh position={[0, -1.15, -0.3]}>
                    <boxGeometry args={[1.56, 0.03, 0.03]} />
                    <meshStandardMaterial color={C.dark} metalness={0.6} roughness={0.4} />
                </mesh>

                {/* Cassettiera */}
                <RoundedBox position={[0.55, -0.83, 0]} args={[0.46, 0.55, 0.62]} radius={0.012} smoothness={3}>
                    <meshStandardMaterial color="#2a2a31" roughness={0.6} />
                </RoundedBox>
                {[-0.12, -0.34].map((y, i) => (
                    <group key={`drawer${i}`}>
                        <mesh position={[0.55, y - 0.6, 0.315]}>
                            <boxGeometry args={[0.4, 0.16, 0.012]} />
                            <meshStandardMaterial color="#33333b" roughness={0.55} />
                        </mesh>
                        <mesh position={[0.55, y - 0.6, 0.325]}>
                            <boxGeometry args={[0.12, 0.016, 0.012]} />
                            <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.25} />
                        </mesh>
                    </group>
                ))}

                {/* Tappetino da scrivania in pelle */}
                <RoundedBox position={[0, -0.469, 0.02]} args={[0.94, 0.006, 0.52]} radius={0.004} smoothness={2}>
                    <meshStandardMaterial color="#201c18" roughness={0.85} />
                </RoundedBox>

                {/* Laptop */}
                <group position={[-0.32, -0.455, 0.02]}>
                    <RoundedBox args={[0.46, 0.018, 0.31]} radius={0.006} smoothness={3}>
                        <meshStandardMaterial color="#1b1b20" metalness={0.5} roughness={0.35} />
                    </RoundedBox>
                    {/* Tastiera e trackpad */}
                    <mesh position={[0, 0.0105, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[0.43, 0.29]} />
                        <meshBasicMaterial map={keyboardTex} toneMapped={false} />
                    </mesh>
                    {/* Cerniera */}
                    <mesh position={[0, 0.014, -0.15]} rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.008, 0.008, 0.42, 12]} />
                        <meshStandardMaterial color="#121216" metalness={0.6} roughness={0.35} />
                    </mesh>
                    <group position={[0, 0.009, -0.14]} rotation={[-0.32, 0, 0]}>
                        <RoundedBox position={[0, 0.13, 0]} args={[0.46, 0.26, 0.012]} radius={0.006} smoothness={3}>
                            <meshStandardMaterial color="#1b1b20" metalness={0.5} roughness={0.35} />
                        </RoundedBox>
                        <mesh position={[0, 0.13, 0.0065]}>
                            <planeGeometry args={[0.42, 0.215]} />
                            <meshBasicMaterial map={laptopTex} toneMapped={false} />
                        </mesh>
                        <mesh position={[0, 0.24, 0.0065]}>
                            <sphereGeometry args={[0.004, 8, 8]} />
                            <meshStandardMaterial color="#0a0a0c" roughness={0.4} />
                        </mesh>
                    </group>
                </group>

                {/* Lampada da scrivania */}
                <group position={[0.62, -0.472, -0.22]}>
                    <mesh>
                        <cylinderGeometry args={[0.075, 0.085, 0.02, 24]} />
                        <meshStandardMaterial color="#17171b" metalness={0.6} roughness={0.4} />
                    </mesh>
                    <mesh position={[0, 0.011, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[0.074, 0.005, 8, 32]} />
                        <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.22} />
                    </mesh>
                    <mesh position={[0, 0.22, 0]}>
                        <cylinderGeometry args={[0.011, 0.014, 0.42, 12]} />
                        <meshStandardMaterial color="#26262c" metalness={0.6} roughness={0.4} />
                    </mesh>
                    <mesh position={[0.05, 0.405, 0]}>
                        <sphereGeometry args={[0.022, 12, 12]} />
                        <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.25} />
                    </mesh>
                    <group position={[0.1, 0.42, 0]} rotation={[0, 0, -0.9]}>
                        <mesh>
                            <coneGeometry args={[0.09, 0.12, 24, 1, true]} />
                            <meshStandardMaterial color="#26262c" metalness={0.5} roughness={0.45} side={THREE.DoubleSide} />
                        </mesh>
                        <mesh position={[0, 0.012, 0]} rotation={[Math.PI, 0, 0]}>
                            <coneGeometry args={[0.074, 0.09, 20, 1, true]} />
                            <meshBasicMaterial color="#ffe1ac" transparent opacity={0.22} side={THREE.BackSide} depthWrite={false} />
                        </mesh>
                        <mesh position={[0, -0.04, 0]}>
                            <sphereGeometry args={[0.024, 12, 12]} />
                            <meshStandardMaterial color="#ffe6b8" emissive="#ffd9a0" emissiveIntensity={1.7} />
                        </mesh>
                    </group>
                    <pointLight position={[0.16, 0.33, 0]} intensity={4} color="#ffd9a0" distance={2.4} decay={2} />
                </group>

                {/* Carte da disegno */}
                <group position={[-0.34, -0.465, 0.26]} rotation={[0, 0.08, 0]}>
                    <mesh rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[0.34, 0.24]} />
                        <meshStandardMaterial color={C.paper} roughness={0.9} />
                    </mesh>
                    <mesh position={[0.02, 0.004, 0.01]} rotation={[-Math.PI / 2, 0, 0.12]}>
                        <planeGeometry args={[0.32, 0.22]} />
                        <meshStandardMaterial color="#ded6c6" roughness={0.9} />
                    </mesh>
                </group>
                {/* Penna */}
                <mesh position={[-0.22, -0.455, 0.28]} rotation={[0, 0.5, Math.PI / 2]}>
                    <cylinderGeometry args={[0.005, 0.005, 0.14, 8]} />
                    <meshStandardMaterial color="#14141a" roughness={0.4} />
                </mesh>

                {/* Portapenne in ceramica con matite e pennelli */}
                <group position={[0.38, -0.418, -0.2]}>
                    <mesh>
                        <cylinderGeometry args={[0.048, 0.042, 0.11, 20]} />
                        <meshStandardMaterial color="#2a2a31" roughness={0.55} metalness={0.1} />
                    </mesh>
                    <mesh position={[0, 0.054, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <circleGeometry args={[0.036, 18]} />
                        <meshStandardMaterial color="#121216" roughness={0.8} />
                    </mesh>
                    <mesh position={[0.008, 0.011, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[0.046, 0.004, 6, 24]} />
                        <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.25} />
                    </mesh>
                    {[
                        [-0.012, 0.02, 0.02, '#c9a35c', 0.17, 0.12],
                        [0.012, -0.015, -0.018, '#d9c6a3', 0.19, -0.16],
                        [-0.006, -0.01, -0.025, '#7a1f2c', 0.16, 0.22],
                        [0.018, 0.012, 0.01, '#1a1a20', 0.2, -0.08],
                    ].map(([x, z, rz, color, len, tilt], i) => (
                        <group key={`pen${i}`} position={[x, 0.055, z]} rotation={[z * 6, 0, tilt]}>
                            <mesh position={[0, len / 2, 0]}>
                                <cylinderGeometry args={[0.0035, 0.004, len, 6]} />
                                <meshStandardMaterial color={color} roughness={0.5} />
                            </mesh>
                            <mesh position={[0, len + 0.007, 0]}>
                                <coneGeometry args={[0.004, 0.018, 6]} />
                                <meshStandardMaterial color={color} roughness={0.4} />
                            </mesh>
                        </group>
                    ))}
                </group>

                {/* Tazza caffè con piattino, crema e cucchiaino */}
                <group position={[0.08, -0.44, 0.26]}>
                    <mesh position={[0, -0.041, 0]}>
                        <cylinderGeometry args={[0.076, 0.082, 0.008, 24]} />
                        <meshStandardMaterial color="#d9cfbc" roughness={0.6} />
                    </mesh>
                    <mesh position={[0, -0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[0.05, 0.0025, 6, 28]} />
                        <meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.3} />
                    </mesh>
                    <mesh>
                        <cylinderGeometry args={[0.045, 0.038, 0.09, 20]} />
                        <meshStandardMaterial color="#e6ddcc" roughness={0.62} />
                    </mesh>
                    <mesh position={[0, 0.044, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[0.041, 0.003, 8, 24]} />
                        <meshStandardMaterial color="#cfc4ae" roughness={0.5} />
                    </mesh>
                    <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <circleGeometry args={[0.038, 20]} />
                        <meshStandardMaterial color="#2b1d14" roughness={0.32} />
                    </mesh>
                    <mesh position={[0.008, 0.041, 0.006]} rotation={[-Math.PI / 2, 0, 0.6]}>
                        <ringGeometry args={[0.012, 0.022, 18, 1, 0, Math.PI * 1.35]} />
                        <meshStandardMaterial color="#b98a5c" roughness={0.45} />
                    </mesh>
                    <mesh position={[0.05, 0.012, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <torusGeometry args={[0.022, 0.006, 10, 18]} />
                        <meshStandardMaterial color="#e6ddcc" roughness={0.62} />
                    </mesh>
                    {/* Cucchiaino sul piattino */}
                    <mesh position={[0.05, -0.031, 0.04]} rotation={[0, -0.5, 0]}>
                        <boxGeometry args={[0.008, 0.0025, 0.075]} />
                        <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.2} />
                    </mesh>
                    <mesh position={[0.075, -0.031, 0.075]} rotation={[-Math.PI / 2, 0, 0]}>
                        <circleGeometry args={[0.012, 12]} />
                        <meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.2} />
                    </mesh>
                    <CoffeeSteam position={[0, 0.052, 0]} />
                </group>
            </group>

            {/* ================= PIANTA DESIGN ================= */}
            <group position={[4.55, 0, -7.3]}>
                {/* Base in ottone */}
                <mesh position={[0, -1.232, 0]}>
                    <cylinderGeometry args={[0.205, 0.215, 0.022, 32]} />
                    <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.35} />
                </mesh>
                {/* Vaso in ceramica opaca */}
                <mesh position={[0, -1.02, 0]}>
                    <cylinderGeometry args={[0.185, 0.142, 0.4, 32]} />
                    <meshStandardMaterial color="#2f3237" roughness={0.92} metalness={0.05} />
                </mesh>
                {/* Bordo */}
                <mesh position={[0, -0.827, 0]}>
                    <cylinderGeometry args={[0.198, 0.19, 0.036, 32]} />
                    <meshStandardMaterial color="#3a3e44" roughness={0.85} metalness={0.05} />
                </mesh>
                {/* Terriccio */}
                <mesh position={[0, -0.842, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.176, 32]} />
                    <meshStandardMaterial color="#3a2b20" roughness={1} />
                </mesh>
                {/* Ghiaia decorativa */}
                {[[-0.08, 0.06], [0.05, -0.07], [0.1, 0.04], [-0.03, -0.05], [0.0, 0.1]].map(([x, z], i) => (
                    <mesh key={`pebble${i}`} position={[x, -0.836, z]} scale={[1, 0.4, 1]}>
                        <sphereGeometry args={[0.022, 8, 6]} />
                        <meshStandardMaterial color={i % 2 ? '#6d6a63' : '#8a877e'} roughness={0.9} />
                    </mesh>
                ))}

                {PLANT_LEAVES.map((leaf, i) => (
                    <group key={`leaf${i}`} position={[0, -0.84, 0]}>
                        <PlantLeaf {...leaf} />
                    </group>
                ))}

                {/* Luce d'accento sulla pianta */}
                <pointLight position={[0.1, 1.5, 0.7]} intensity={7} color="#ffe3bd" distance={4.5} decay={2} />
            </group>

            {/* ================= OROLOGIO ================= */}
            <group position={[4.35, 2.35, -8.44]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.2, 0.2, 0.03, 28]} />
                    <meshStandardMaterial color="#15151a" metalness={0.4} roughness={0.5} />
                </mesh>
                <mesh position={[0, 0, 0.018]}>
                    <circleGeometry args={[0.17, 32]} />
                    <meshStandardMaterial color="#efe7d8" roughness={0.6} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.01]}>
                    <torusGeometry args={[0.2, 0.012, 10, 32]} />
                    <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.05, 0.022]}>
                    <boxGeometry args={[0.008, 0.12, 0.004]} />
                    <meshStandardMaterial color="#1a1a1e" />
                </mesh>
                <mesh position={[0.035, 0.005, 0.022]} rotation={[0, 0, -1.1]}>
                    <boxGeometry args={[0.008, 0.08, 0.004]} />
                    <meshStandardMaterial color="#1a1a1e" />
                </mesh>
                <mesh position={[0, 0, 0.024]}>
                    <circleGeometry args={[0.012, 12]} />
                    <meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.3} />
                </mesh>
            </group>

            {/* ================= BIDONE A PEDALE ================= */}
            <group position={[2.1, 0, -4.2]}>
                <mesh position={[0, -1.06, 0]}>
                    <cylinderGeometry args={[0.13, 0.12, 0.36, 20]} />
                    <meshStandardMaterial color={C.steelDark} metalness={0.7} roughness={0.4} />
                </mesh>
                <mesh position={[0, -0.87, 0]}>
                    <cylinderGeometry args={[0.135, 0.135, 0.035, 20]} />
                    <meshStandardMaterial color="#1b1b20" metalness={0.6} roughness={0.45} />
                </mesh>
                <mesh position={[0, -1.2, 0.12]}>
                    <boxGeometry args={[0.1, 0.02, 0.08]} />
                    <meshStandardMaterial color="#1b1b20" metalness={0.6} roughness={0.45} />
                </mesh>
            </group>

            {/* ================= LUCI ================= */}
            <ambientLight intensity={0.85} />
            <hemisphereLight args={['#cdd6dd', '#3a2f28', 0.55]} />

            {/* Occhi di bue a soffitto */}
            {[-2.2, 1.6].map((x, i) => (
                <group key={`spot${i}`} position={[x, 3.15, i === 0 ? -3.2 : -2.4]}>
                    <mesh>
                        <cylinderGeometry args={[0.12, 0.14, 0.12, 20]} />
                        <meshStandardMaterial color="#1b1b20" metalness={0.6} roughness={0.4} />
                    </mesh>
                    <mesh position={[0, -0.07, 0]}>
                        <sphereGeometry args={[0.06, 12, 12]} />
                        <meshStandardMaterial color="#ffe6b8" emissive="#ffd9a0" emissiveIntensity={1.5} />
                    </mesh>
                    <pointLight position={[0, -0.25, 0]} intensity={14} color="#ffd9a0" distance={6} decay={2} />
                </group>
            ))}

            {/* Luce chiave sul lettino */}
            <pointLight position={[-0.8, 2.5, -3.3]} intensity={22} color="#fff1dd" distance={9} decay={2} />

            {/* Riempimento frontale e laterale */}
            <pointLight position={[0, 2.2, 1.4]} intensity={14} color="#ffe6c8" distance={15} decay={2} />
            <pointLight position={[-3.4, 1.9, -1.8]} intensity={8} color="#ffd9a0" distance={10} decay={2} />
            <pointLight position={[3.4, 1.9, -1.8]} intensity={8} color="#ffd9a0" distance={10} decay={2} />

            {/* Lavaggio parete flash */}
            <pointLight position={[-2.4, 2.4, -7.4]} intensity={14} color="#ffd9a0" distance={6} />
            <pointLight position={[2.4, 2.4, -7.4]} intensity={14} color="#ffd9a0" distance={6} />
        </group>
    );
};

const signWrap = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '5px',
    padding: '10px 22px',
    border: '1px solid rgba(233, 216, 176, 0.22)',
    background: 'rgba(12, 11, 10, 0.4)',
    color: '#efe4d0',
    fontFamily: "'Inter', system-ui, sans-serif",
    textAlign: 'center',
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
};

const signKicker = {
    fontSize: '10px',
    letterSpacing: '0.42em',
    textTransform: 'uppercase',
    color: 'rgba(239, 228, 208, 0.55)',
};

const signMain = {
    fontSize: '22px',
    fontWeight: 600,
    letterSpacing: '0.2em',
    textTransform: 'uppercase',
};

export { StudioRoom };
