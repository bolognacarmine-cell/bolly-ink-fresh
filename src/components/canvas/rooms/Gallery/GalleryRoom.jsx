import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useTexture, Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FALLBACK_PROJECTS } from '../../../../config/texturePreloadList';

/**
 * GalleryRoom — Galleria dei tatuaggi di Christian
 *
 * - Parete di mattoni rossi all'americana, con scritte dipinte
 * - Flash di tatuaggi inchiodati al muro
 * - I lavori appesi come panni stesi su due funi con catenaria
 */

const ROPE_X = 7.05;       // metà larghezza fune
const ROPE_Z = -4.7;
const LINE_TOP = 2.55;
const LINE_BOTTOM = 1.15;
const SAG = 0.32;          // curvatura catenaria
const PRINT_W = 2.3;
const PRINT_H = 1.25;

const ropeY = (x, base) => base - SAG * (1 - Math.pow(x / ROPE_X, 2));

/**
 * Parete di mattoni proceduralmente disegnata su canvas: malta,
 * mattoni con variazione di tono, usura e scritte dipinte a mano.
 */
const makeBrickTexture = () => {
    const W = 2048;
    const H = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Malta
    ctx.fillStyle = '#6f665b';
    ctx.fillRect(0, 0, W, H);

    // Mattoni (16 m × 8 m di parete: ~128 px/m)
    const bw = 34;
    const bh = 11;
    const gap = 2;
    let row = 0;
    for (let y = 0; y < H; y += bh + gap) {
        const off = (row % 2) * ((bw + gap) / 2);
        for (let x = -bw; x < W + bw; x += bw + gap) {
            const t = Math.random();
            const r = 92 + t * 36;
            const g = 40 + t * 16;
            const b = 30 + t * 12;
            ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
            ctx.fillRect(x + off, y, bw, bh);
            if (Math.random() < 0.3) {
                ctx.fillStyle = 'rgba(0,0,0,0.12)';
                ctx.fillRect(x + off + Math.random() * bw * 0.5, y + Math.random() * bh * 0.4, bw * 0.35, bh * 0.5);
            }
        }
        row++;
    }

    // Usura e macchie
    for (let i = 0; i < 340; i++) {
        ctx.fillStyle = `rgba(22,12,8,${Math.random() * 0.09})`;
        ctx.beginPath();
        ctx.arc(Math.random() * W, Math.random() * H, 3 + Math.random() * 26, 0, Math.PI * 2);
        ctx.fill();
    }

    // Velo scuro: il muro resta di sfondo, meno invadente
    ctx.fillStyle = 'rgba(16, 11, 8, 0.26)';
    ctx.fillRect(0, 0, W, H);

    // Scritte dipinte sul muro (in alto, sopra la fune e il neon)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(20, 10, 6, 0.55)';
    ctx.fillStyle = 'rgba(247, 237, 216, 0.97)';
    ctx.font = 'bold 118px Georgia, "Times New Roman", serif';
    ctx.translate(W * 0.5, H * 0.155);
    ctx.rotate(-0.012);
    ctx.strokeText('BOLLY INK', 0, 0);
    ctx.fillText('BOLLY INK', 0, 0);

    // Titolo in stile tattoo: corsivo con fioriture
    ctx.font = 'italic 700 74px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(240, 224, 190, 0.92)';
    ctx.fillText('I lavori di Christian', 0, 78);

    ctx.strokeStyle = 'rgba(240, 224, 190, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-330, 96);
    ctx.bezierCurveTo(-120, 112, 120, 112, 330, 96);
    ctx.stroke();
    // riccioli laterali
    for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 330, 96);
        ctx.bezierCurveTo(s * 360, 86, s * 372, 108, s * 344, 112);
        ctx.stroke();
    }
    ctx.restore();

    // Scritta verticale sul lato sinistro
    ctx.save();
    ctx.fillStyle = 'rgba(214, 178, 120, 0.5)';
    ctx.font = 'bold 44px Georgia, "Times New Roman", serif';
    ctx.translate(W * 0.09, H * 0.72);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('CHRISTIAN · TATTOO ARTIST', 0, 0);
    ctx.restore();

    // Graffi sopra le scritte per farle sembrare vissute
    for (let i = 0; i < 90; i++) {
        ctx.strokeStyle = `rgba(154,144,131,${0.15 + Math.random() * 0.3})`;
        ctx.lineWidth = 1 + Math.random() * 2;
        const x = Math.random() * W;
        const y = Math.random() * H * 0.35;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (Math.random() - 0.5) * 60, y + Math.random() * 30);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
};

/**
 * Pavimento in assi di legno, disegnato su canvas.
 */
const makeWoodTexture = () => {
    const W = 1024;
    const H = 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#2a1e15';
    ctx.fillRect(0, 0, W, H);

    const ph = 42; // altezza asse in px
    for (let y = 0; y < H; y += ph) {
        let x = -Math.random() * 220;
        while (x < W) {
            const len = 190 + Math.random() * 260;
            const t = Math.random();
            const r = 50 + t * 26;
            const g = 34 + t * 18;
            const b = 22 + t * 12;
            ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
            ctx.fillRect(x + 2, y + 2, len - 4, ph - 4);
            // venature
            ctx.strokeStyle = 'rgba(18,10,6,0.28)';
            ctx.lineWidth = 1;
            for (let k = 0; k < 3; k++) {
                const yy = y + 6 + Math.random() * (ph - 12);
                ctx.beginPath();
                ctx.moveTo(x + 5, yy);
                ctx.bezierCurveTo(
                    x + len * 0.3, yy + (Math.random() - 0.5) * 6,
                    x + len * 0.6, yy + (Math.random() - 0.5) * 6,
                    x + len - 5, yy + (Math.random() - 0.5) * 4
                );
                ctx.stroke();
            }
            // nodo occasionale
            if (Math.random() < 0.12) {
                const kx = x + 20 + Math.random() * (len - 40);
                const ky = y + 8 + Math.random() * (ph - 16);
                ctx.strokeStyle = 'rgba(15,8,4,0.4)';
                ctx.beginPath();
                ctx.ellipse(kx, ky, 4 + Math.random() * 4, 2 + Math.random() * 2, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            x += len;
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 3);
    tex.anisotropy = 8;
    return tex;
};

/**
 * Intreccio della cesta, disegnato su canvas.
 */
const makeWeaveTexture = () => {
    const S = 256;
    const canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#5e472e';
    ctx.fillRect(0, 0, S, S);
    const c = 16;
    for (let y = 0; y < S; y += c) {
        for (let x = 0; x < S; x += c) {
            const even = ((x / c) + (y / c)) % 2 === 0;
            ctx.fillStyle = even ? '#8a6b45' : '#75583a';
            ctx.fillRect(x + 1, y + 1, c - 2, c - 2);
            ctx.fillStyle = 'rgba(255, 235, 200, 0.10)';
            ctx.fillRect(x + 1, y + 1, c - 2, 3);
        }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 2);
    tex.anisotropy = 8;
    return tex;
};

const Rope = ({ base }) => {
    const geo = useMemo(() => {
        const pts = [];
        for (let i = 0; i <= 40; i++) {
            const x = -ROPE_X + (2 * ROPE_X * i) / 40;
            pts.push(new THREE.Vector3(x, ropeY(x, base), ROPE_Z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        return new THREE.TubeGeometry(curve, 64, 0.026, 8, false);
    }, [base]);
    return (
        <mesh geometry={geo}>
            <meshStandardMaterial color="#a08a63" roughness={0.9} />
        </mesh>
    );
};

const HangingPrint = ({ texture, x, base, tilt, phase, title, onDragStart }) => {
    const topY = ropeY(x, base) - 0.02;

    const geo = useMemo(() => {
        const g = new THREE.PlaneGeometry(PRINT_W, PRINT_H, 18, 12);
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const px = pos.getX(i);
            const py = pos.getY(i);
            const u = (px + PRINT_W / 2) / PRINT_W;       // 0..1 da sinistra
            const v = (PRINT_H / 2 - py) / PRINT_H;       // 0 in alto, 1 in basso
            pos.setZ(i, 0.055 * Math.sin(u * Math.PI * 2 + phase) * v);
            pos.setY(i, py - 0.05 * Math.sin(u * Math.PI) * v * v);
        }
        g.computeVertexNormals();
        return g;
    }, [phase]);

    return (
        <group
            position={[x, topY, ROPE_Z]}
            rotation={[0, 0, tilt]}
            onPointerDown={onDragStart}
            onPointerOver={() => { document.body.style.cursor = 'grab'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        >
            {/* Stampo di tessuto */}
            <mesh geometry={geo} position={[0, -PRINT_H / 2, 0]}>
                <meshStandardMaterial map={texture} roughness={0.9} side={THREE.DoubleSide} />
            </mesh>

            {/* Mollette in legno */}
            {[-PRINT_W / 2 + 0.35, PRINT_W / 2 - 0.35].map((px, i) => (
                <group key={`pin${i}`} position={[px, -0.01, 0.01]} rotation={[0, 0, i ? -0.08 : 0.08]}>
                    <mesh>
                        <boxGeometry args={[0.04, 0.13, 0.03]} />
                        <meshStandardMaterial color="#8a6a45" roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 0.045, 0]}>
                        <boxGeometry args={[0.052, 0.016, 0.016]} />
                        <meshStandardMaterial color="#b8b0a0" metalness={0.7} roughness={0.4} />
                    </mesh>
                </group>
            ))}

            {/* Etichetta */}
            <Html position={[0, -PRINT_H - 0.22, 0.06]} center distanceFactor={3.5} occlude={false}>
                <div style={captionStyle}>{title}</div>
            </Html>
        </group>
    );
};

/**
 * Faretto dedicato: illumina un punto preciso (i lavori appesi).
 */
const FocusedSpot = ({ from, to, intensity = 30, angle = 0.6, on = true }) => {
    const lightRef = useRef();
    const targetRef = useRef();
    useEffect(() => {
        if (lightRef.current && targetRef.current) {
            lightRef.current.target = targetRef.current;
        }
    }, []);
    return (
        <>
            <spotLight
                ref={lightRef}
                position={from}
                angle={angle}
                penumbra={0.65}
                intensity={on ? intensity : 0}
                color="#ffe6c0"
                distance={14}
            />
            <object3D ref={targetRef} position={to} />
        </>
    );
};

const SPOTS = [
    { from: [0, 4.1, -3.2], to: [0, 3.6, -5.9], intensity: 22, angle: 0.45 },
    { from: [-3.6, 3.3, -2.2], to: [-2.8, 1.9, -4.7] },
    { from: [3.6, 3.3, -2.2], to: [2.8, 1.9, -4.7] },
    { from: [-3.6, 2.1, -2.2], to: [-2.8, 0.6, -4.7], intensity: 24 },
    { from: [3.6, 2.1, -2.2], to: [2.8, 0.6, -4.7], intensity: 24 },
];

/**
 * Corpo del faretto visibile, puntato sul bersaglio e cliccabile
 * per accendere/spegnere il suo spot.
 */
const SpotFixture = ({ from, to, on, onToggle }) => {
    const stemLen = Math.max(0.3, 4.7 - from[1]);
    return (
        <group>
            {/* Cavo di sospensione */}
            <mesh position={[from[0], from[1] + stemLen / 2, from[2]]}>
                <cylinderGeometry args={[0.012, 0.012, stemLen, 6]} />
                <meshStandardMaterial color="#141414" roughness={0.8} />
            </mesh>
            <group position={from} onUpdate={(g) => g.lookAt(to[0], to[1], to[2])}>
                <mesh
                    rotation={[Math.PI / 2, 0, 0]}
                    onClick={onToggle}
                    onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                    onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                >
                    <cylinderGeometry args={[0.075, 0.095, 0.2, 16]} />
                    <meshStandardMaterial color="#1b1b1f" metalness={0.6} roughness={0.4} />
                </mesh>
                {/* Lente */}
                <mesh position={[0, 0, 0.105]} onClick={onToggle}>
                    <circleGeometry args={[0.058, 20]} />
                    <meshStandardMaterial
                        color={on ? '#ffe9bf' : '#3a352c'}
                        emissive={on ? '#ffca7a' : '#000000'}
                        emissiveIntensity={on ? 2.2 : 0}
                    />
                </mesh>
                {/* Area di click più comoda */}
                <mesh
                    position={[0, 0, 0.05]}
                    onClick={onToggle}
                    onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                    onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                >
                    <sphereGeometry args={[0.42, 10, 8]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>
            </group>
        </group>
    );
};

const GalleryRoom = () => {
    const projects = FALLBACK_PROJECTS;
    const frontTextures = useTexture(projects.map((p) => p.front));
    frontTextures.forEach((tex) => { if (tex) tex.colorSpace = THREE.SRGBColorSpace; });

    const brickTex = useMemo(makeBrickTexture, []);
    const woodTex = useMemo(makeWoodTexture, []);
    const weaveTex = useMemo(makeWeaveTexture, []);
    const xs = [-5.1, -1.7, 1.7, 5.1];

    // Trascinamento delle stampe lungo le funi: ogni fune scorre in
    // parallelo; arrivata a fondo corsa trascina anche l'altra fune.
    const { camera } = useThree();
    const controls = useThree((s) => s.controls);
    const [offsets, setOffsets] = useState({ top: 0, bottom: 0 });
    const [bulbsOn, setBulbsOn] = useState([true, true, true]);
    const toggleBulb = (i) => setBulbsOn((b) => b.map((v, k) => (k === i ? !v : v)));
    const [spotsOn, setSpotsOn] = useState([true, true, true, true, true]);
    const toggleSpot = (i) => setSpotsOn((s) => s.map((v, k) => (k === i ? !v : v)));
    const dragRef = useRef(null);

    const startDrag = (e, line) => {
        e.stopPropagation();
        const clientX = e.clientX ?? e.nativeEvent?.clientX ?? 0;
        dragRef.current = { line, lastX: clientX };
        if (controls) controls.enabled = false;
        document.body.style.cursor = 'grabbing';
    };

    useEffect(() => {
        const move = (ev) => {
            const d = dragRef.current;
            if (!d) return;
            const dist = Math.abs(camera.position.z - ROPE_Z);
            const worldH = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;
            const worldPerPx = worldH / window.innerHeight;
            const dx = (ev.clientX - d.lastX) * worldPerPx;
            d.lastX = ev.clientX;
            setOffsets((o) => {
                const other = d.line === 'top' ? 'bottom' : 'top';
                const LIM = 1.1;
                const next = { ...o };
                let v = o[d.line] + dx;
                if (v > LIM) {
                    next[other] = Math.max(-LIM, Math.min(LIM, o[other] + (v - LIM)));
                    v = LIM;
                } else if (v < -LIM) {
                    next[other] = Math.max(-LIM, Math.min(LIM, o[other] + (v + LIM)));
                    v = -LIM;
                }
                next[d.line] = v;
                return next;
            });
        };
        const up = () => {
            dragRef.current = null;
            if (controls) controls.enabled = true;
            document.body.style.cursor = 'auto';
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        return () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
        };
    }, [camera, controls]);

    return (
        <group>
            {/* Pavimento in legno */}
            <mesh position={[0, -1.25, -3]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[16, 12]} />
                <meshStandardMaterial map={woodTex} roughness={0.82} />
            </mesh>

            {/* Soffitto */}
            <mesh position={[0, 4.7, -3]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[16, 12]} />
                <meshStandardMaterial color="#171310" roughness={0.95} />
            </mesh>

            {/* Lampadine Edison appese (cliccabili per accenderle/spegnerle) */}
            {[-3.4, 0, 3.4].map((x, i) => {
                const on = bulbsOn[i];
                const toggle = (e) => { e.stopPropagation(); toggleBulb(i); };
                return (
                    <group key={`edison${i}`} position={[x, 0, -2.2]}>
                        <mesh position={[0, 3.35, 0]}>
                            <cylinderGeometry args={[0.006, 0.006, 2.7, 6]} />
                            <meshStandardMaterial color="#141414" roughness={0.8} />
                        </mesh>
                        <mesh position={[0, 1.96, 0]}>
                            <cylinderGeometry args={[0.045, 0.055, 0.12, 12]} />
                            <meshStandardMaterial color={C_BRASS} metalness={0.85} roughness={0.3} />
                        </mesh>
                        {/* Bulbo */}
                        <mesh
                            position={[0, 1.84, 0]}
                            onClick={toggle}
                            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
                            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
                        >
                            <sphereGeometry args={[0.095, 18, 16]} />
                            <meshStandardMaterial
                                color={on ? '#ffdcae' : '#8a8278'}
                                emissive={on ? '#ffae52' : '#000000'}
                                emissiveIntensity={on ? 2.4 : 0}
                                transparent
                                opacity={0.92}
                                roughness={0.15}
                            />
                        </mesh>
                        {/* Area di click più comoda */}
                        <mesh position={[0, 1.84, 0]} onClick={toggle}>
                            <sphereGeometry args={[0.24, 10, 8]} />
                            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                        </mesh>
                        {/* Filamento */}
                        <mesh position={[0, 1.82, 0]}>
                            <cylinderGeometry args={[0.01, 0.01, 0.06, 6]} />
                            <meshStandardMaterial
                                color={on ? '#ff9d3c' : '#4a463f'}
                                emissive={on ? '#ff9d3c' : '#000000'}
                                emissiveIntensity={on ? 3 : 0}
                            />
                        </mesh>
                        {on && <pointLight position={[0, 1.78, 0]} intensity={16} color="#ffb765" distance={7} decay={2} />}
                    </group>
                );
            })}

            {/* Parete di mattoni all'americana */}
            <mesh position={[0, 1.2, -6]}>
                <planeGeometry args={[16, 8]} />
                <meshStandardMaterial map={brickTex} roughness={0.95} />
            </mesh>

            {/* Pali in legno che reggono le funi */}
            {[-ROPE_X, ROPE_X].map((x, i) => (
                <group key={`post${i}`} position={[x, 0, ROPE_Z]}>
                    <mesh position={[0, 0.75, 0]}>
                        <cylinderGeometry args={[0.085, 0.1, 4.0, 14]} />
                        <meshStandardMaterial color="#4a382a" roughness={0.75} />
                    </mesh>
                    <mesh position={[0, 2.8, 0]}>
                        <sphereGeometry args={[0.11, 16, 14]} />
                        <meshStandardMaterial color="#4a382a" roughness={0.75} />
                    </mesh>
                    {/* Ganci in ottone per le funi */}
                    {[LINE_TOP, LINE_BOTTOM].map((base, k) => (
                        <mesh key={`hook${k}`} position={[0, ropeY(x, base), 0]} rotation={[0, 0, Math.PI / 2]}>
                            <torusGeometry args={[0.05, 0.012, 8, 16]} />
                            <meshStandardMaterial color={C_BRASS} metalness={0.85} roughness={0.3} />
                        </mesh>
                    ))}
                </group>
            ))}

            {/* Fune superiore e inferiore */}
            <Rope base={LINE_TOP} />
            <Rope base={LINE_BOTTOM} />

            {/* Stampe appese: 4 sopra, 4 sotto */}
            {projects.map((project, i) => {
                const top = i < 4;
                const line = top ? 'top' : 'bottom';
                const x = xs[i % 4] + offsets[line];
                return (
                    <HangingPrint
                        key={project.id}
                        texture={frontTextures[i]}
                        title={project.title}
                        x={x}
                        base={top ? LINE_TOP : LINE_BOTTOM}
                        tilt={(i % 2 ? -1 : 1) * (0.035 + (i % 3) * 0.012)}
                        phase={i * 1.3}
                        onDragStart={(e) => startDrag(e, line)}
                    />
                );
            })}

            {/* Insegna neon */}
            <Html position={[0, 2.88, -5.88]} center distanceFactor={6} occlude={false}>
                <div style={neonStyle}>TATTOO</div>
            </Html>

            {/* Cesta dei panni con stampe dentro */}
            <group position={[0, 0, -2.8]}>
                {/* Corpo intrecciato */}
                <mesh position={[0, -1.0, 0]}>
                    <cylinderGeometry args={[0.44, 0.34, 0.5, 24, 1, true]} />
                    <meshStandardMaterial map={weaveTex} roughness={0.9} side={THREE.DoubleSide} />
                </mesh>
                {/* Fondo */}
                <mesh position={[0, -1.244, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.34, 24]} />
                    <meshStandardMaterial color="#5e472e" roughness={0.95} />
                </mesh>
                {/* Bordo */}
                <mesh position={[0, -0.745, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.44, 0.035, 10, 32]} />
                    <meshStandardMaterial color="#7a5f3e" roughness={0.9} />
                </mesh>

                {/* Stampe infilate dentro, che sbucano dal bordo */}
                {[0, 1, 2].map((i) => (
                    <mesh
                        key={`basket-print${i}`}
                        position={[-0.13 + i * 0.13, -0.62 - i * 0.04, 0.02 - i * 0.05]}
                        rotation={[-0.45 - i * 0.08, 0.15 - i * 0.12, 0.08 * (i - 1)]}
                    >
                        <planeGeometry args={[0.6, 0.36]} />
                        <meshStandardMaterial
                            map={frontTextures[(i * 3 + 1) % 8]}
                            side={THREE.DoubleSide}
                            roughness={0.9}
                        />
                    </mesh>
                ))}

                {/* Rotoli di carta */}
                {[[-0.22, 0.12, 0.16], [0.2, -0.05, -0.12], [0.02, 0.2, -0.18]].map((p, i) => (
                    <mesh
                        key={`roll${i}`}
                        position={[p[0], -0.55 - i * 0.03, p[2]]}
                        rotation={[0.25 - i * 0.15, 0, p[1] * 2]}
                    >
                        <cylinderGeometry args={[0.055, 0.055, 0.55, 14, 1, true]} />
                        <meshStandardMaterial color="#e8dfcc" roughness={0.92} side={THREE.DoubleSide} />
                    </mesh>
                ))}
            </group>

            {/* Faretti a fuoco sui lavori di Christian (cliccabili per accenderli/spegnerli) */}
            {SPOTS.map((spot, i) => (
                <React.Fragment key={`spot${i}`}>
                    <FocusedSpot from={spot.from} to={spot.to} intensity={spot.intensity} angle={spot.angle} on={spotsOn[i]} />
                    <SpotFixture
                        from={spot.from}
                        to={spot.to}
                        on={spotsOn[i]}
                        onToggle={(e) => { e.stopPropagation(); toggleSpot(i); }}
                    />
                </React.Fragment>
            ))}

            {/* Luci */}
            <ambientLight intensity={0.45} />
            <pointLight position={[0, 2.6, -2]} intensity={30} color="#ffd9a8" distance={12} />
            <spotLight position={[0, 3.4, -2]} angle={0.95} penumbra={0.6} intensity={30} color="#fff1da" />
        </group>
    );
};

const C_BRASS = '#c9ab63';

const neonStyle = {
    color: '#ffd9c2',
    fontFamily: "Georgia, 'Times New Roman', serif",
    fontStyle: 'italic',
    fontWeight: 700,
    letterSpacing: '0.28em',
    fontSize: '44px',
    whiteSpace: 'nowrap',
    textShadow:
        '0 0 6px #ff8a5c, 0 0 14px #ff6a3d, 0 0 28px #ff4d2e, 0 0 52px rgba(255,77,46,0.6)',
    pointerEvents: 'none',
};

const captionStyle = {
    color: 'rgba(238, 230, 214, 0.85)',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontWeight: 500,
    letterSpacing: '0.22em',
    fontSize: '12px',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    textShadow: '0 1px 6px rgba(0, 0, 0, 0.65)',
};

export { GalleryRoom };
