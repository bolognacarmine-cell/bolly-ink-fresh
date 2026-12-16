import React, { useMemo } from 'react';
import { useTexture, RoundedBox, Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import { createJapaneseRugTexture } from '../../textures/japaneseRug';
import { FALLBACK_PROJECTS } from '../../../../config/texturePreloadList';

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
        src: '/portfolio/studio-samurai-bn.jpg',
        title: 'RONIN',
        description: 'Ronin in bianco e nero con katana, mano con cybersigil rosso in primo piano e timbro Bolly Ink in basso a sinistra. Flash di Christian, immagine intera in verticale.',
        x: -2.4,
        frame: [1.02, 1.28],
        mat: [0.90, 1.16],
        img: [0.78, 1.04],
    },
    {
        src: '/portfolio/studio-maschere.jpg',
        title: 'MASCHERE',
        description: 'Due maschere giapponesi cornute con serpenti, nastri rossi e fiori di ciliegio. Flash a colori di Christian, immagine intera in orizzontale.',
        x: 0,
        frame: [1.8, 1.12],
        mat: [1.62, 0.964],
        img: [1.5, 0.844],
    },
    {
        src: '/portfolio/studio-lingua.jpg',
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

const StudioRoom = () => {
    // Quadri in cornice sulla parete di fondo (STUDIO_ART qui sopra)
    const flashTex = useTexture(STUDIO_ART.map((a) => a.src));
    flashTex.forEach((t) => { if (t) t.colorSpace = THREE.SRGBColorSpace; });

    // Illustrazione scontornata: Christian che tatua la cliente sul lettino
    const tattooTex = useTexture('/christian-tattoo-color1.png');
    tattooTex.colorSpace = THREE.SRGBColorSpace;

    // Tappeto in stile giapponese sotto la postazione (variante a onde)
    const matTex = useMemo(() => createJapaneseRugTexture({ width: 768, height: 672, variant: 'seigaiha' }), []);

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

                {/* Ink caps */}
                {[-0.16, -0.08, 0].map((x, i) => (
                    <mesh key={`cap${i}`} position={[x, -0.125, 0.19]}>
                        <cylinderGeometry args={[0.028, 0.022, 0.05, 14]} />
                        <meshStandardMaterial color="#0f0f13" roughness={0.35} />
                    </mesh>
                ))}

                {/* Scatola guanti */}
                <RoundedBox position={[-0.28, -0.125, 0.17]} args={[0.17, 0.05, 0.13]} radius={0.01} smoothness={3}>
                    <meshStandardMaterial color="#3d6f9e" roughness={0.6} />
                </RoundedBox>
                <mesh position={[-0.28, -0.099, 0.17]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.11, 0.07]} />
                    <meshStandardMaterial color="#e8eef4" roughness={0.8} />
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

                {/* Rotolo carta sul ripiano inferiore */}
                <mesh position={[-0.1, -0.71, 0.14]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.07, 0.07, 0.28, 20]} />
                    <meshStandardMaterial color={C.paper} roughness={0.95} />
                </mesh>

                {/* Scatole forniture */}
                <RoundedBox position={[0.18, -0.72, -0.1]} args={[0.3, 0.12, 0.24]} radius={0.012} smoothness={3}>
                    <meshStandardMaterial color="#d8d1c2" roughness={0.9} />
                </RoundedBox>
                <RoundedBox position={[0.18, -0.6, -0.1]} args={[0.26, 0.1, 0.2]} radius={0.012} smoothness={3}>
                    <meshStandardMaterial color="#b9b2a4" roughness={0.9} />
                </RoundedBox>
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
                <RoundedBox position={[0, 0.1, 0]} args={[1.5, 1.9, 0.52]} radius={0.02} smoothness={3}>
                    <meshStandardMaterial color="#23232a" metalness={0.35} roughness={0.5} />
                </RoundedBox>
                {/* Interno */}
                <mesh position={[0, 0.1, 0.265]}>
                    <planeGeometry args={[1.32, 1.72]} />
                    <meshStandardMaterial color="#121319" roughness={0.9} />
                </mesh>
                {/* Vetro */}
                <mesh position={[0, 0.1, 0.272]}>
                    <planeGeometry args={[1.32, 1.72]} />
                    <meshStandardMaterial
                        color="#bcd4e0"
                        metalness={0.1}
                        roughness={0.08}
                        transparent
                        opacity={0.22}
                    />
                </mesh>
                {/* Ripiani */}
                {[-0.45, 0.15, 0.72].map((y, i) => (
                    <mesh key={`shelf${i}`} position={[0, y, 0.16]}>
                        <boxGeometry args={[1.3, 0.02, 0.36]} />
                        <meshStandardMaterial color="#4a4a52" metalness={0.5} roughness={0.4} />
                    </mesh>
                ))}
                {/* Materiali sui ripiani */}
                {[[-0.4, -0.38], [-0.1, -0.38], [0.25, -0.38], [-0.3, 0.22], [0.15, 0.22], [0.35, 0.22]].map(([x, y], i) => (
                    <mesh key={`supply${i}`} position={[x, y, 0.17]}>
                        <boxGeometry args={[0.16, 0.14, 0.14]} />
                        <meshStandardMaterial color={i % 2 ? '#d8d2c4' : '#a8b4bc'} roughness={0.85} />
                    </mesh>
                ))}
                {/* Striscia luminosa interna */}
                <mesh position={[0, 0.92, 0.1]}>
                    <boxGeometry args={[1.2, 0.015, 0.03]} />
                    <meshStandardMaterial color="#dff2fa" emissive="#cfe6f0" emissiveIntensity={1.2} />
                </mesh>
                {/* Maniglia */}
                <mesh position={[0.58, 0.1, 0.29]}>
                    <boxGeometry args={[0.03, 0.4, 0.03]} />
                    <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.25} />
                </mesh>
                <pointLight position={[0, 1.4, 0.3]} intensity={6} color="#cfe6f0" distance={2.4} />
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
                {/* Boccette inchiostro */}
                {[-0.7, -0.45, -0.2, 0.05, 0.3, 0.55].map((x, i) => (
                    <group key={`ink${i}`} position={[x, 1.13, 0]}>
                        <mesh>
                            <cylinderGeometry args={[0.045, 0.045, 0.14, 14]} />
                            <meshStandardMaterial color="#141418" roughness={0.4} />
                        </mesh>
                        <mesh position={[0, 0.085, 0]}>
                            <cylinderGeometry args={[0.03, 0.03, 0.03, 12]} />
                            <meshStandardMaterial color={C.cream} roughness={0.7} />
                        </mesh>
                    </group>
                ))}
                {/* Scatole sul ripiano basso */}
                {[-0.55, -0.1, 0.4].map((x, i) => (
                    <RoundedBox key={`box${i}`} position={[x, 0.64, 0]} args={[0.34, 0.14, 0.24]} radius={0.01} smoothness={3}>
                        <meshStandardMaterial color={i % 2 ? '#cfc8b8' : '#8e969c'} roughness={0.85} />
                    </RoundedBox>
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

                {/* Laptop */}
                <group position={[-0.32, -0.455, 0.02]}>
                    <RoundedBox args={[0.46, 0.018, 0.31]} radius={0.006} smoothness={3}>
                        <meshStandardMaterial color="#1b1b20" metalness={0.5} roughness={0.35} />
                    </RoundedBox>
                    <mesh position={[0, 0.012, 0]}>
                        <boxGeometry args={[0.4, 0.004, 0.26]} />
                        <meshStandardMaterial color="#26262c" roughness={0.5} />
                    </mesh>
                    <group position={[0, 0.009, -0.14]} rotation={[-0.32, 0, 0]}>
                        <RoundedBox position={[0, 0.13, 0]} args={[0.46, 0.26, 0.012]} radius={0.006} smoothness={3}>
                            <meshStandardMaterial color="#1b1b20" metalness={0.5} roughness={0.35} />
                        </RoundedBox>
                        <mesh position={[0, 0.13, 0.008]}>
                            <planeGeometry args={[0.41, 0.21]} />
                            <meshStandardMaterial color="#0e1a24" emissive="#2f6f8f" emissiveIntensity={0.55} />
                        </mesh>
                    </group>
                </group>

                {/* Lampada da scrivania */}
                <group position={[0.62, -0.472, -0.22]}>
                    <mesh>
                        <cylinderGeometry args={[0.075, 0.085, 0.02, 20]} />
                        <meshStandardMaterial color="#17171b" metalness={0.6} roughness={0.4} />
                    </mesh>
                    <mesh position={[0, 0.22, 0]}>
                        <cylinderGeometry args={[0.012, 0.014, 0.42, 10]} />
                        <meshStandardMaterial color="#26262c" metalness={0.6} roughness={0.4} />
                    </mesh>
                    <mesh position={[0.1, 0.42, 0]} rotation={[0, 0, -0.9]}>
                        <coneGeometry args={[0.09, 0.12, 20, 1, true]} />
                        <meshStandardMaterial color="#26262c" metalness={0.5} roughness={0.45} side={THREE.DoubleSide} />
                    </mesh>
                    <mesh position={[0.14, 0.37, 0]}>
                        <sphereGeometry args={[0.025, 10, 10]} />
                        <meshStandardMaterial color="#ffe6b8" emissive="#ffd9a0" emissiveIntensity={1.6} />
                    </mesh>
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

                {/* Tazza caffè */}
                <group position={[0.08, -0.44, 0.26]}>
                    <mesh>
                        <cylinderGeometry args={[0.045, 0.038, 0.09, 16]} />
                        <meshStandardMaterial color="#e6ddcc" roughness={0.7} />
                    </mesh>
                    <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <circleGeometry args={[0.038, 16]} />
                        <meshStandardMaterial color="#2b1d14" roughness={0.4} />
                    </mesh>
                    <mesh position={[0.048, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <torusGeometry args={[0.022, 0.006, 8, 14]} />
                        <meshStandardMaterial color="#e6ddcc" roughness={0.7} />
                    </mesh>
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
