import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Billboard, Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useScene } from '../../../../context/SceneContext';
import { createJapaneseRugTexture } from '../../textures/japaneseRug';
import { BookingPhone, BookingHint } from '../../props/BookingPhone';

/**
 * CorridorRoom — Ingresso dello studio tattoo Bolly Ink
 *
 * Ambiente a tema tattoo:
 * - Christian al centro che saluta
 * - Insegna neon "BOLLY INK TATTOO"
 * - Flash art incorniciate alle pareti
 * - Macchina per tatuaggi, boccette d'inchiostro, lampade a sospensione
 * - Due porte: STUDIO (sinistra) e GALLERY (destra)
 */
const CorridorRoom = () => {
    const { setCurrentRoom } = useScene();
    const [christianBodyTex, christianForearmTex] = useTexture([
        '/christian-body-color-v2.png',
        '/christian-forearm-color-v2.png',
    ]);

    // Tatuaggi per i quadri alle pareti
    const wallArt = useTexture([
        '/portfolio/p01.jpg',
        '/portfolio/p02.jpg',
        '/portfolio/p03.jpg',
        '/portfolio/p04.jpg',
        '/portfolio/p05.jpg',
        '/portfolio/p06.jpg',
    ]);
    wallArt.forEach((t) => { if (t) t.colorSpace = THREE.SRGBColorSpace; });

    // Tappeto in stile giapponese ai piedi di Christian
    const rugTexture = useMemo(() => createJapaneseRugTexture(), []);
    // UI del monitor del PC personale
    const screenTexture = useMemo(() => createScreenTexture(), []);
    // Targhe delle porte: placche texture sulla porta (leggibili e sempre dentro la porta)
    const plaqueStudioTex = useMemo(() => createDoorPlaqueTexture('Sala 01', 'Studio'), []);
    const plaqueGalleryTex = useMemo(() => createDoorPlaqueTexture('Sala 02', 'Galleria'), []);
    // Parquet delicato in quercia chiara per il pavimento del corridoio
    const parquetTex = useMemo(() => createParquetTexture(), []);
    const greetingRef = useRef();
    const neonRef = useRef();
    const forearmRef = useRef();
    const [lampsOn, setLampsOn] = useState([true, true, true]);
    const toggleLamp = (i) => setLampsOn((l) => l.map((v, k) => (k === i ? !v : v)));

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (neonRef.current) {
            // sfarfallio neon
            const flicker = 0.85 + Math.sin(t * 8) * 0.05 + (Math.random() > 0.98 ? -0.3 : 0);
            neonRef.current.style.opacity = String(flicker);
        }
        if (forearmRef.current) {
            // saluto: avambraccio e mano oscillano dal perno a metà avambraccio
            forearmRef.current.rotation.z = Math.sin(t * 2.4) * 0.08;
        }
    });

    const enter = (room) => setCurrentRoom(room);
    const cursorOn = () => { document.body.style.cursor = 'pointer'; };
    const cursorOff = () => { document.body.style.cursor = 'auto'; };

    return (
        <group>
            {/* ============ STRUTTURA ============ */}
            {/* Pavimento in legno scuro */}
            <mesh position={[0, -1.25, -4]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[12, 14]} />
                <meshStandardMaterial map={parquetTex} roughness={0.75} />
            </mesh>

            {/* Tappeto in stile giapponese ai piedi di Christian */}
            <mesh position={[0, -1.238, -6.9]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[3.5, 4.7]} />
                <meshStandardMaterial map={rugTexture} roughness={0.95} />
            </mesh>

            {/* Soffitto */}
            <mesh position={[0, 3.4, -4]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[12, 14]} />
                <meshStandardMaterial color="#131019" />
            </mesh>

            {/* Parete di fondo */}
            <mesh position={[0, 1.1, -10]}>
                <planeGeometry args={[12, 9]} />
                <meshStandardMaterial color="#26202b" roughness={0.95} />
            </mesh>

            {/* Pareti laterali */}
            <mesh position={[-6, 1.1, -4]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[14, 9]} />
                <meshStandardMaterial color="#221d28" roughness={0.95} />
            </mesh>
            <mesh position={[6, 1.1, -4]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[14, 9]} />
                <meshStandardMaterial color="#221d28" roughness={0.95} />
            </mesh>

            {/* ============ FLASH ART ALLE PARETI ============ */}
            {/* Parete sinistra — 3 quadri */}
            {[0, 1, 2].map((i) => (
                <group key={`L${i}`} position={[-5.94, 1.4 - i * 0.1, -2 - i * 2.4]} rotation={[0, Math.PI / 2, 0]}>
                    <mesh position={[0, 0, 0]}>
                        <planeGeometry args={[1.95, 1.15]} />
                        <meshStandardMaterial color="#0d0d10" />
                    </mesh>
                    <mesh position={[0, 0, 0.01]}>
                        <planeGeometry args={[1.75, 0.98]} />
                        <meshStandardMaterial color="#f3eee4" />
                    </mesh>
                    {/* Tatuaggio */}
                    <mesh position={[0, 0, 0.02]}>
                        <planeGeometry args={[1.65, 0.9]} />
                        <meshBasicMaterial map={wallArt[i]} toneMapped={false} />
                    </mesh>
                </group>
            ))}

            {/* Parete destra — 3 quadri */}
            {[0, 1, 2].map((i) => (
                <group key={`R${i}`} position={[5.94, 1.4 - i * 0.1, -2 - i * 2.4]} rotation={[0, -Math.PI / 2, 0]}>
                    <mesh position={[0, 0, 0]}>
                        <planeGeometry args={[1.95, 1.15]} />
                        <meshStandardMaterial color="#0d0d10" />
                    </mesh>
                    <mesh position={[0, 0, 0.01]}>
                        <planeGeometry args={[1.75, 0.98]} />
                        <meshStandardMaterial color="#f3eee4" />
                    </mesh>
                    <mesh position={[0, 0, 0.02]}>
                        <planeGeometry args={[1.65, 0.9]} />
                        <meshBasicMaterial map={wallArt[3 + i]} toneMapped={false} />
                    </mesh>
                </group>
            ))}

            {/* ============ INSEGNA NEON (sopra Christian) ============ */}
            <Billboard position={[0, 2.85, -9.5]}>
                <Html center distanceFactor={9} occlude={false}>
                    <div ref={neonRef} style={neonStyle}>BOLLY INK</div>
                </Html>
            </Billboard>
            <Billboard position={[0, 2.43, -9.5]}>
                <Html center distanceFactor={11} occlude={false}>
                    <div style={subNeonStyle}>TATTOO STUDIO · CHRISTIAN</div>
                </Html>
            </Billboard>

            {/* ============ CHRISTIAN CHE SALUTA ============ */}
            <Billboard ref={greetingRef} position={[0, 0.4, -7.9]}>
                {/* Avambraccio + mano animati: perno a metà avambraccio, pezzo dietro il corpo
                    (la linguetta oltre il perno resta coperta dal moncone statico) */}
                <group ref={forearmRef} position={[-0.5265, 0.8862, -0.002]}>
                    <mesh position={[0.5265, -0.8862, 0]}>
                        <planeGeometry args={[2.0, 3.55]} />
                        <meshBasicMaterial map={christianForearmTex} transparent toneMapped={false} />
                    </mesh>
                </group>
                {/* Corpo statico (mano/avambraccio rimossi, moncone e gomito presenti) */}
                <mesh>
                    <planeGeometry args={[2.0, 3.55]} />
                    <meshBasicMaterial map={christianBodyTex} transparent toneMapped={false} />
                </mesh>
            </Billboard>

            {/* ============ PORTA STUDIO ============ */}
            <group
                position={[-3.7, 0.1, -9.9]}
                onClick={(e) => { e.stopPropagation(); enter('studio'); }}
                onPointerOver={(e) => { e.stopPropagation(); cursorOn(); }}
                onPointerOut={cursorOff}
            >
                <mesh position={[0, 0, 0]}>
                    <planeGeometry args={[2.6, 4.2]} />
                    <meshStandardMaterial color="#6b4c37" roughness={0.65} metalness={0.1} emissive="#3a2417" emissiveIntensity={0.25} />
                </mesh>
                <mesh position={[0, 0, 0.02]}>
                    <planeGeometry args={[2.15, 3.8]} />
                    <meshStandardMaterial color="#171009" roughness={0.9} />
                </mesh>
                {/* Maniglia in ottone */}
                <mesh position={[0.78, -0.1, 0.06]}>
                    <sphereGeometry args={[0.06, 12, 12]} />
                    <meshStandardMaterial color="#b89a5e" metalness={0.9} roughness={0.25} />
                </mesh>
                <mesh position={[0, 1.15, 0.06]}>
                    <planeGeometry args={[1.55, 0.78]} />
                    <meshBasicMaterial map={plaqueStudioTex} transparent toneMapped={false} depthWrite={false} />
                </mesh>
            </group>

            {/* ============ PORTA GALLERY ============ */}
            <group
                position={[3.7, 0.1, -9.9]}
                onClick={(e) => { e.stopPropagation(); enter('gallery'); }}
                onPointerOver={(e) => { e.stopPropagation(); cursorOn(); }}
                onPointerOut={cursorOff}
            >
                <mesh position={[0, 0, 0]}>
                    <planeGeometry args={[2.6, 4.2]} />
                    <meshStandardMaterial color="#5f584f" roughness={0.6} metalness={0.25} emissive="#2c2822" emissiveIntensity={0.25} />
                </mesh>
                <mesh position={[0, 0, 0.02]}>
                    <planeGeometry args={[2.15, 3.8]} />
                    <meshStandardMaterial color="#15130f" roughness={0.9} />
                </mesh>
                {/* Maniglia in ottone */}
                <mesh position={[-0.78, -0.1, 0.06]}>
                    <sphereGeometry args={[0.06, 12, 12]} />
                    <meshStandardMaterial color="#b89a5e" metalness={0.9} roughness={0.25} />
                </mesh>
                <mesh position={[0, 1.15, 0.06]}>
                    <planeGeometry args={[1.55, 0.78]} />
                    <meshBasicMaterial map={plaqueGalleryTex} transparent toneMapped={false} depthWrite={false} />
                </mesh>
            </group>

            {/* ================= RECEPTION (sinistra) ================= */}
            <group position={[-4.3, 0, -3]} rotation={[0, 0.25, 0]}>
                {/* Banco */}
                <RoundedBox position={[0, -0.85, 0]} args={[2.6, 0.9, 1.1]} radius={0.04} smoothness={4}>
                    <meshStandardMaterial color="#3d2d22" roughness={0.75} />
                </RoundedBox>
                <RoundedBox position={[0, -0.37, 0]} args={[2.72, 0.06, 1.22]} radius={0.02} smoothness={4}>
                    <meshStandardMaterial color="#543d2c" roughness={0.45} />
                </RoundedBox>

                {/* Poltrona davanti al banco */}
                <PaddedArmchair position={[0.15, 0, 1.05]} rotation={[0, 0.12, 0]} />

                {/* Lampada da lavoro articolata */}
                <group position={[-0.6, -0.315, -0.45]}>
                    <mesh>
                        <cylinderGeometry args={[0.09, 0.1, 0.05, 20]} />
                        <meshStandardMaterial color="#1c1b21" metalness={0.6} roughness={0.4} />
                    </mesh>
                    <mesh position={[0.12, 0.36, -0.05]} rotation={[0.2, 0, -0.32]}>
                        <cylinderGeometry args={[0.012, 0.012, 0.7, 8]} />
                        <meshStandardMaterial color="#2b2a30" metalness={0.5} roughness={0.5} />
                    </mesh>
                    <group position={[0.3, 0.62, -0.18]} rotation={[-0.55, 0, 0.75]}>
                        <mesh>
                            <coneGeometry args={[0.14, 0.22, 24, 1, true]} />
                            <meshStandardMaterial color="#2b2a30" metalness={0.5} roughness={0.45} side={THREE.DoubleSide} />
                        </mesh>
                        <mesh position={[0, -0.06, 0]}>
                            <sphereGeometry args={[0.05, 12, 12]} />
                            <meshStandardMaterial color="#ffe6b8" emissive="#ffd9a0" emissiveIntensity={1.6} />
                        </mesh>
                        <pointLight position={[0, -0.18, 0]} intensity={6} color="#ffd9a0" distance={3} />
                    </group>
                </group>
                {/* Telefono per prenotazioni WhatsApp */}
                <BookingPhone position={[0.92, -0.33, 0.12]} rotation={[0, -0.12, 0]} />

            </group>

            {/* ================= POSTAZIONE TATTOO (destra) ================= */}
            <group position={[4.3, 0, -3]} rotation={[0, -0.25, 0]}>
                {/* Mobile workstation */}
                <RoundedBox position={[0, -0.85, 0]} args={[1.9, 0.9, 1.15]} radius={0.04} smoothness={4}>
                    <meshStandardMaterial color="#26252c" roughness={0.55} metalness={0.15} />
                </RoundedBox>
                {/* Piano in acciaio */}
                <RoundedBox position={[0, -0.38, 0]} args={[1.98, 0.05, 1.22]} radius={0.015} smoothness={4}>
                    <meshStandardMaterial color="#a9adb2" metalness={0.85} roughness={0.3} />
                </RoundedBox>

                {/* PC personale (spostato dalla reception) */}
                <group position={[0.2, -0.015, -0.1]}>
                {/* PC personale — monitor (cliccabile: apre WhatsApp) */}
                <group
                    position={[-0.45, -0.34, -0.16]}
                    onClick={(e) => {
                        e.stopPropagation();
                        window.open('https://wa.me/393803792891', '_blank', 'noopener');
                    }}
                    onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                    onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                >
                    <mesh position={[0, 0.012, 0]}>
                        <cylinderGeometry args={[0.1, 0.11, 0.024, 24]} />
                        <meshStandardMaterial color="#1b1b20" metalness={0.5} roughness={0.4} />
                    </mesh>
                    <mesh position={[0, 0.1, 0]}>
                        <cylinderGeometry args={[0.018, 0.024, 0.17, 16]} />
                        <meshStandardMaterial color="#26262c" metalness={0.6} roughness={0.35} />
                    </mesh>
                    <RoundedBox position={[0, 0.3, 0]} args={[0.58, 0.35, 0.028]} radius={0.012} smoothness={4}>
                        <meshStandardMaterial color="#141418" metalness={0.3} roughness={0.5} />
                    </RoundedBox>
                    <mesh position={[0, 0.3, 0.016]}>
                        <planeGeometry args={[0.53, 0.3]} />
                        <meshBasicMaterial map={screenTexture} toneMapped={false} />
                    </mesh>
                    <mesh position={[0.24, 0.14, 0.016]}>
                        <sphereGeometry args={[0.006, 8, 8]} />
                        <meshStandardMaterial color="#ffd9a0" emissive="#ffd9a0" emissiveIntensity={1.5} />
                    </mesh>
                    {/* Indicazione: il PC apre WhatsApp */}
                    <Html position={[0, 0.74, 0]} center distanceFactor={9} occlude={false}>
                        <BookingHint />
                    </Html>
                </group>

                {/* Tastiera */}
                <group position={[-0.45, -0.3325, 0.13]}>
                    <RoundedBox args={[0.42, 0.015, 0.14]} radius={0.006} smoothness={3}>
                        <meshStandardMaterial color="#1c1c22" metalness={0.3} roughness={0.5} />
                    </RoundedBox>
                    {[-0.045, -0.015, 0.015, 0.045].map((z, i) => (
                        <mesh key={`keyrow${i}`} position={[0, 0.009, z]}>
                            <boxGeometry args={[0.36, 0.002, 0.02]} />
                            <meshStandardMaterial color="#2e2e35" roughness={0.7} />
                        </mesh>
                    ))}
                </group>

                {/* Mouse */}
                <RoundedBox position={[-0.15, -0.328, 0.13]} args={[0.055, 0.024, 0.09]} radius={0.012} smoothness={4}>
                    <meshStandardMaterial color="#202026" metalness={0.3} roughness={0.45} />
                </RoundedBox>

                </group>
                {/* Torre PC sotto il banco */}
                <RoundedBox position={[1.3, -1.03, 0.15]} args={[0.22, 0.44, 0.42]} radius={0.02} smoothness={3}>
                    <meshStandardMaterial color="#1d1d23" metalness={0.35} roughness={0.5} />
                </RoundedBox>
                <mesh position={[1.3, -1.0, 0.362]}>
                    <planeGeometry args={[0.18, 0.36]} />
                    <meshStandardMaterial color="#101014" emissive="#22333b" emissiveIntensity={0.25} />
                </mesh>
                <mesh position={[1.3, -0.87, 0.364]}>
                    <sphereGeometry args={[0.008, 8, 8]} />
                    <meshStandardMaterial color="#ffd9a0" emissive="#ffd9a0" emissiveIntensity={1.4} />
                </mesh>

                {/* Poltrona davanti alla postazione */}
                <PaddedArmchair position={[0.1, 0, 1.1]} rotation={[0, -0.15, 0]} color="#232029" />

                {/* Matita */}
                <mesh position={[0.62, -0.345, -0.28]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.3, 8]} />
                    <meshStandardMaterial color="#c9a35c" roughness={0.6} metalness={0.2} />
                </mesh>

                {/* Quaderno */}
                <group position={[0.32, -0.355, 0.3]} rotation={[0, 0.35, 0]}>
                    <RoundedBox position={[0, 0.008, 0]} args={[0.32, 0.016, 0.24]} radius={0.006} smoothness={3}>
                        <meshStandardMaterial color="#e8dfcc" roughness={0.95} />
                    </RoundedBox>
                    <RoundedBox position={[0, 0.02, 0]} args={[0.34, 0.012, 0.26]} radius={0.008} smoothness={3}>
                        <meshStandardMaterial color="#4a3626" roughness={0.7} />
                    </RoundedBox>
                    <mesh position={[0.09, 0.027, 0]}>
                        <boxGeometry args={[0.014, 0.004, 0.262]} />
                        <meshStandardMaterial color="#1a181c" roughness={0.8} />
                    </mesh>
                    <mesh position={[-0.06, 0.027, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[0.09, 0.05]} />
                        <meshStandardMaterial color="#d8ccb2" roughness={0.9} />
                    </mesh>
                </group>

            </group>

            {/* Lampade a sospensione (cliccabili per accenderle/spegnerle) */}
            {[-3.5, 0, 3.5].map((x, i) => {
                const on = lampsOn[i];
                const toggle = (e) => { e.stopPropagation(); toggleLamp(i); };
                return (
                    <group key={`lamp${i}`} position={[x, 0, -5]}>
                        <mesh position={[0, 2.9, 0]}>
                            <cylinderGeometry args={[0.01, 0.01, 1.0, 6]} />
                            <meshStandardMaterial color="#222" />
                        </mesh>
                        <mesh
                            position={[0, 2.35, 0]}
                            onClick={toggle}
                            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                        >
                            <coneGeometry args={[0.35, 0.4, 16, 1, true]} />
                            <meshStandardMaterial color="#3a3a44" side={2} />
                        </mesh>
                        {/* Bulbo */}
                        <mesh position={[0, 2.2, 0]} onClick={toggle}>
                            <sphereGeometry args={[0.12, 12, 12]} />
                            <meshStandardMaterial
                                color={on ? '#ffd9a0' : '#6b6259'}
                                emissive={on ? '#ffd9a0' : '#000000'}
                                emissiveIntensity={on ? 1.2 : 0}
                            />
                        </mesh>
                        {/* Area di click più comoda */}
                        <mesh position={[0, 2.28, 0]} onClick={toggle}>
                            <sphereGeometry args={[0.62, 10, 8]} />
                            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                        </mesh>
                        {on && <pointLight position={[0, 2.1, 0]} intensity={20} color="#ffcf9e" distance={7} />}
                    </group>
                );
            })}

            {/* ============ LUCI ============ */}
            <ambientLight intensity={0.7} />
            <pointLight position={[0, 1.6, -6.5]} intensity={35} color="#fff3e0" distance={9} />
            <spotLight position={[0, 3, -9]} angle={0.7} penumbra={0.5} intensity={40} color="#ffffff" target-position={[0, 0, -8]} />
            <pointLight position={[-4, 2.4, -6]} intensity={15} color="#ffca96" distance={8} />
            <pointLight position={[4, 2.4, -6]} intensity={15} color="#ffe0bb" distance={8} />
        </group>
    );
};

const neonStyle = {
    color: '#f3e8d7',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontWeight: 800,
    letterSpacing: '0.12em',
    fontSize: '36px',
    whiteSpace: 'nowrap',
    textShadow: '0 0 10px rgba(255, 241, 214, 0.85), 0 0 26px rgba(255, 224, 178, 0.55), 0 0 52px rgba(255, 214, 160, 0.35)',
    transition: 'opacity 0.05s',
    pointerEvents: 'none',
};

const subNeonStyle = {
    color: '#c7b9a6',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontWeight: 600,
    letterSpacing: '0.26em',
    fontSize: '13px',
    whiteSpace: 'nowrap',
    textShadow: '0 0 8px rgba(199, 185, 166, 0.5), 0 0 18px rgba(199, 185, 166, 0.25)',
    pointerEvents: 'none',
};



/**
 * Poltrona da ufficio imbottita con braccioli e base a rotelle.
 */
const PaddedArmchair = ({ position = [0, 0, 0], rotation = [0, 0, 0], color = '#2c2622' }) => (
    <group position={position} rotation={rotation}>
        {/* Base a cinque razze con rotelle */}
        {[0, 1, 2, 3, 4].map((i) => {
            const a = (i * Math.PI * 2) / 5;
            return (
                <group key={`spoke${i}`} rotation={[0, a, 0]}>
                    <mesh position={[0, -1.19, 0.14]} rotation={[0.1, 0, 0]}>
                        <boxGeometry args={[0.03, 0.028, 0.3]} />
                        <meshStandardMaterial color="#1b1b20" metalness={0.5} roughness={0.5} />
                    </mesh>
                    <mesh position={[0, -1.22, 0.285]}>
                        <sphereGeometry args={[0.034, 10, 8]} />
                        <meshStandardMaterial color="#131316" roughness={0.6} />
                    </mesh>
                </group>
            );
        })}
        {/* Colonna */}
        <mesh position={[0, -1.0, 0]}>
            <cylinderGeometry args={[0.03, 0.036, 0.4, 12]} />
            <meshStandardMaterial color="#7c8186" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Sedile imbottito */}
        <RoundedBox position={[0, -0.76, 0]} args={[0.52, 0.12, 0.48]} radius={0.05} smoothness={4}>
            <meshStandardMaterial color={color} roughness={0.72} />
        </RoundedBox>
        {/* Braccioli */}
        {[-1, 1].map((s) => (
            <group key={`arm${s}`}>
                <mesh position={[s * 0.28, -0.67, 0.02]}>
                    <cylinderGeometry args={[0.014, 0.014, 0.14, 8]} />
                    <meshStandardMaterial color="#7c8186" metalness={0.8} roughness={0.3} />
                </mesh>
                <RoundedBox position={[s * 0.28, -0.59, 0.02]} args={[0.07, 0.045, 0.4]} radius={0.018} smoothness={3}>
                    <meshStandardMaterial color={color} roughness={0.72} />
                </RoundedBox>
            </group>
        ))}
        {/* Schienale imbottito */}
        <RoundedBox position={[0, -0.42, 0.23]} rotation={[0.1, 0, 0]} args={[0.52, 0.55, 0.11]} radius={0.045} smoothness={4}>
            <meshStandardMaterial color={color} roughness={0.72} />
        </RoundedBox>
        {/* Bottoni capitonné */}
        {[[-0.12, -0.5], [0.12, -0.5], [0, -0.36]].map(([x, y], i) => (
            <mesh key={`button${i}`} position={[x, y, 0.285]} rotation={[0.1, 0, 0]}>
                <sphereGeometry args={[0.012, 8, 8]} />
                <meshStandardMaterial color="#1e1a17" roughness={0.8} />
            </mesh>
        ))}
    </group>
);

/**
 * UI minimale per il monitor del PC personale (canvas procedurale).
 */
function createScreenTexture() {
    const w = 530;
    const h = 300;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0c1218';
    ctx.fillRect(0, 0, w, h);

    // Barra superiore
    ctx.fillStyle = '#111a21';
    ctx.fillRect(0, 0, w, 34);
    ['#e0605a', '#e0b45a', '#69c06a'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(18 + i * 16, 17, 4.5, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2b3a45';
    ctx.fillRect(190, 13, 150, 8);

    // Sidebar
    ctx.fillStyle = '#0f161c';
    ctx.fillRect(0, 34, 100, h - 34);
    for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i === 0 ? '#2f6f8f' : '#1d2b34';
        ctx.fillRect(16, 54 + i * 30, 68, 10);
    }

    // Titolo
    ctx.fillStyle = '#2f6f8f';
    ctx.fillRect(124, 56, 120, 10);

    // Card
    const card = (x, y, cw, ch) => {
        ctx.fillStyle = '#111b22';
        ctx.fillRect(x, y, cw, ch);
        ctx.strokeStyle = '#1e2c35';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
    };
    card(124, 82, 180, 90);
    card(320, 82, 180, 90);
    card(124, 188, 376, 82);

    // Grafico
    ctx.strokeStyle = '#4aa3c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(140, 150);
    ctx.lineTo(162, 132);
    ctx.lineTo(184, 142);
    ctx.lineTo(206, 112);
    ctx.lineTo(228, 124);
    ctx.lineTo(250, 100);
    ctx.lineTo(284, 116);
    ctx.stroke();

    // Righe di testo
    ctx.fillStyle = '#24343f';
    for (let i = 0; i < 4; i++) {
        ctx.fillRect(340, 104 + i * 16, 130 - i * 18, 6);
    }

    // Blocco contenuto
    ctx.fillStyle = '#17303d';
    ctx.fillRect(140, 204, 110, 50);
    ctx.fillStyle = '#24343f';
    for (let i = 0; i < 3; i++) {
        ctx.fillRect(266, 208 + i * 15, 210 - i * 30, 6);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

/**
 * Parquet delicato in quercia chiara: doghe a tono morbido con venature
 * sottili e fughe fine, disegnato su canvas e ripetuto sul pavimento.
 */
function createParquetTexture() {
    const S = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#b59a78';
    ctx.fillRect(0, 0, S, S);

    const rowH = 64;
    for (let y = 0; y < S; y += rowH) {
        let x = -Math.random() * 200;
        while (x < S) {
            const len = 230 + Math.random() * 240;
            const f = 1 + (Math.random() - 0.5) * 0.13;
            ctx.fillStyle = `rgb(${(181 * f) | 0},${(154 * f) | 0},${(120 * f) | 0})`;
            ctx.fillRect(x + 1.5, y + 1.5, len - 3, rowH - 3);

            // venature morbide
            ctx.strokeStyle = 'rgba(122, 95, 67, 0.16)';
            ctx.lineWidth = 1.4;
            for (let g = 0; g < 3; g++) {
                const gy = y + 10 + Math.random() * (rowH - 20);
                ctx.beginPath();
                ctx.moveTo(x + 6, gy);
                ctx.bezierCurveTo(
                    x + len * 0.3, gy + (Math.random() - 0.5) * 7,
                    x + len * 0.65, gy + (Math.random() - 0.5) * 7,
                    x + len - 6, gy + (Math.random() - 0.5) * 5
                );
                ctx.stroke();
            }
            // nodo occasionale, molto tenue
            if (Math.random() < 0.07) {
                ctx.strokeStyle = 'rgba(110, 84, 58, 0.25)';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(x + 30 + Math.random() * (len - 60), y + rowH / 2, 5 + Math.random() * 4, 3 + Math.random() * 2, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            x += len;
        }
    }

    // Fughe tra le doghe
    ctx.strokeStyle = 'rgba(138, 111, 79, 0.85)';
    ctx.lineWidth = 3;
    for (let y = 0; y <= S; y += rowH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(S, y);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.anisotropy = 8;
    return tex;
}

/**
 * Targa della porta in stile UI professionale: placca scura effetto vetro
 * smerigliato con ombra morbida, doppio bordo ottone, numero sala in ottone
 * spaziato, divisore con rombo, nome grande in crema e micro-marchio in basso.
 */
function createDoorPlaqueTexture(eyebrow, name) {
    const W = 1024;
    const H = 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Placca: gradiente scuro caldo con ombra portata
    const grad = ctx.createLinearGradient(0, 36, 0, H - 36);
    grad.addColorStop(0, '#2b2620');
    grad.addColorStop(0.55, '#1a1714');
    grad.addColorStop(1, '#100e0c');
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(46, 36, W - 92, H - 72, 38);
    ctx.fill();
    ctx.restore();

    // Bordo esterno in ottone
    ctx.strokeStyle = 'rgba(201, 163, 92, 0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(46, 36, W - 92, H - 72, 38);
    ctx.stroke();
    // Filetto interno
    ctx.strokeStyle = 'rgba(242, 234, 217, 0.26)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(64, 54, W - 128, H - 108, 28);
    ctx.stroke();

    // Numero sala (ottone, molto spaziato)
    ctx.fillStyle = '#c9a35c';
    ctx.font = "600 62px 'Inter', sans-serif";
    try { ctx.letterSpacing = '22px'; } catch (e) { /* non supportato */ }
    ctx.fillText(eyebrow.toUpperCase(), W / 2, 142);
    try { ctx.letterSpacing = '0px'; } catch (e) { /* non supportato */ }

    // Divisore con rombo centrale
    ctx.strokeStyle = 'rgba(201, 163, 92, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 185, 212);
    ctx.lineTo(W / 2 - 26, 212);
    ctx.moveTo(W / 2 + 26, 212);
    ctx.lineTo(W / 2 + 185, 212);
    ctx.stroke();
    ctx.save();
    ctx.translate(W / 2, 212);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#c9a35c';
    ctx.fillRect(-11, -11, 22, 22);
    ctx.restore();

    // Nome (riduce il font se troppo largo, es. GALLERIA)
    let size = 192;
    const label = name.toUpperCase();
    try { ctx.letterSpacing = '10px'; } catch (e) { /* non supportato */ }
    ctx.font = `800 ${size}px 'Inter', sans-serif`;
    while (ctx.measureText(label).width > 810 && size > 60) {
        size -= 8;
        ctx.font = `800 ${size}px 'Inter', sans-serif`;
    }
    ctx.fillStyle = '#f5eedd';
    ctx.fillText(label, W / 2, 322);
    try { ctx.letterSpacing = '0px'; } catch (e) { /* non supportato */ }

    // Micro-marchio in basso
    ctx.fillStyle = 'rgba(242, 234, 217, 0.45)';
    ctx.font = "600 34px 'Inter', sans-serif";
    try { ctx.letterSpacing = '14px'; } catch (e) { /* non supportato */ }
    ctx.fillText('BOLLY INK', W / 2, 432);
    try { ctx.letterSpacing = '0px'; } catch (e) { /* non supportato */ }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

export { CorridorRoom };