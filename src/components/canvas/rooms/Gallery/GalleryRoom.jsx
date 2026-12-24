import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useTexture, Html, RoundedBox } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FALLBACK_PROJECTS, TIKTOK_PROJECTS } from '../../../../config/texturePreloadList';
import { useMotion } from '../../../../context/MotionContext';

/**
 * GalleryRoom — Galleria dei tatuaggi di Christian (stile museo elegante)
 *
 * - Parete neutra calda con un'unica scritta dipinta stile tattoo in alto
 *   ("Alcuni dei miei lavori", gotico con ombra rossa)
 * - Quadri in cornici minimali nere con passepartout e targhetta in ottone,
 *   illuminati da faretti dedicati (click = zoom/dettaglio); le anteprime
 *   verticali dei video sono incorniciate a tutta altezza, per intero
 * - Telecamera che punta alla parete e trasmette su monitor il video scelto
 *   dal visitatore (pallino rosso sui quadri con video)
 */

// Parete galleria elegante: quadri incorniciati (minimali, nere) in due file,
// dispensa in legno con VHS sul lato destro, pianta sul sinistro.
// Le anteprime verticali (poster dei video) hanno cornici dedicate al loro
// formato, così l'immagine si vede per intero senza ritagli.
const GALLERY_FRAMES = [
    { src: '/portfolio/videos/posters/ig01-tigre.webp', projId: 'ig01', x: -3.9, y: 2.35, frame: [1.16, 1.9], mat: [1.04, 1.78], img: [0.917, 1.63] },
    { src: '/portfolio/videos/posters/ig02-leoni.webp', projId: 'ig02', x: -1.3, y: 2.35, frame: [1.16, 1.9], mat: [1.04, 1.78], img: [0.917, 1.63] },
    { src: '/portfolio/ig03-oni-vertical.webp', projId: 'ig03', x: 1.3, y: 2.35, frame: [1.16, 1.9], mat: [1.04, 1.78], img: [0.917, 1.63] },
    { src: '/portfolio/videos/posters/ig06-volto-bendato.webp', projId: 'ig06', x: 3.3, y: 2.35, frame: [1.16, 1.9], mat: [1.04, 1.78], img: [0.917, 1.63], captionLabel: 'PRIMA', detailTitle: 'VOLTO BENDATO — PRIMA', desc: 'Prima: lo stencil viola trasferito sulla pelle, il disegno viene posizionato sul braccio prima di iniziare il tatuaggio.' },
    { src: '/portfolio/ig06-volto-dopo-vertical.webp', projId: 'ig06', x: 4.45, y: 2.35, frame: [1.16, 1.9], mat: [1.04, 1.78], img: [0.917, 1.63], captionLabel: 'DOPO', detailTitle: 'VOLTO BENDATO — DOPO', desc: 'Dopo: il tatuaggio finito in black & grey realistico, volto di donna con benda sugli occhi. Il video mostra la sessione completa.' },
    { src: '/portfolio/ig07-figure-vertical.webp', projId: 'ig07', x: -2.6, y: 0.33, frame: [1.16, 1.9], mat: [1.04, 1.78], img: [0.917, 1.63] },
    { src: '/portfolio/videos/posters/ig08-koi.webp', projId: 'ig08', x: 0, y: 0.33, frame: [1.46, 1.87], mat: [1.34, 1.75], img: [1.22, 1.63] },
    { src: '/portfolio/tiktok-cybersigilism-prima-v.webp', tiktokId: 'tt02', title: 'CYBERSIGILISM', captionLabel: 'PRIMA', detailTitle: 'CYBERSIGILISM — PRIMA', desc: 'Prima: il disegno cybersigil viene steso sul braccio con la penna, linee organiche e agguagliate che seguono il muscolo.', video: '/portfolio/videos/tiktok-cybersigilism.mp4', poster: '/portfolio/videos/posters/tiktok-cybersigilism.webp' },
    { src: '/portfolio/tiktok-cybersigilism-dopo-v.webp', tiktokId: 'tt02', title: 'CYBERSIGILISM', captionLabel: 'DOPO', detailTitle: 'CYBERSIGILISM — DOPO', desc: 'Dopo: le linee tattoo sul braccio e il lavoro sottostante, eseguito da Christian. Video TikTok @__bolly_ink.', video: '/portfolio/videos/tiktok-cybersigilism.mp4', poster: '/portfolio/videos/posters/tiktok-cybersigilism.webp' },
    { src: '/portfolio/tattoo/item-10poster.jpg.webp', title: 'KOI E ONDE', desc: 'Koi e fiori sulla gamba: primo step del contorno, ripreso in video.', video: '/portfolio/tattoo/item-10.mp4', poster: '/portfolio/tattoo/item-10poster.jpg.webp' },
];

// Quadri verticali sulle pareti laterali (evidenza Instagram "tattoo"):
// sinistra 3x3, destra 3x2 — misma cornice piccola e immagine intera.
const sf = (src, wall, z, y, extra) => ({ src, wall, z, y, ...extra });
const SIDE_FRAMES = [
    sf('/portfolio/tattoo/item-02.webp', 'left', -4.6, 2.6, { title: 'SERPENTE', desc: 'Piccolo tatuaggio sul braccio: serpente avvolto tra foglie e raggi di sole.' }),
    sf('/portfolio/tattoo/item-03-poster.webp', 'left', -2.2, 2.6, { title: 'SPADA', desc: "Sessione in video: spada e angeli sull'avambraccio, pulizia a fine lavoro.", video: '/portfolio/tattoo/item-03.mp4', poster: '/portfolio/tattoo/item-03-poster.webp' }),
    sf('/portfolio/tattoo/item-04-cover.jpg', 'left', 0.2, 2.6, { title: 'NOMI', desc: 'Scritta in corsivo con i nomi Luca, Roberto e Manuel, video della sessione.', video: '/portfolio/tattoo/item-04.mp4', poster: '/portfolio/tattoo/item-04-poster.webp' }),
    sf('/portfolio/tattoo/item-06.webp', 'left', -4.6, 1.35, { title: 'NOTHING ELSE MATTERS', desc: "Scritta in corsivo sul braccio: Nothing else matters." }),
    sf('/portfolio/tattoo/item-08-poster.webp', 'left', -2.2, 1.35, { title: 'CORONA', desc: 'Corona sul braccio, video a fine sessione.', video: '/portfolio/tattoo/item-08.mp4', poster: '/portfolio/tattoo/item-08-poster.webp' }),
    sf('/portfolio/tattoo/item-09.webp', 'left', 0.2, 1.35, { title: 'KOI — PRIMA SESSIONE', desc: 'Koi sulla gamba, prima sessione di contorno completata: first step 1/2.' }),
    sf('/portfolio/tattoo/item-11.webp', 'left', -4.6, 0.1, { title: 'GUERRIERO', desc: 'Ritratto realistico in bianco e nero sul braccio: guerriero con elmo cornuto.' }),
    sf('/portfolio/tattoo/item-12.webp', 'left', -2.2, 0.1, { title: 'TEMPIO', desc: 'Tempio greco in blackwork sul polpaccio, con scalinata tra le rocce.' }),
    sf('/portfolio/tattoo/item-13.webp', 'left', 0.2, 0.1, { title: 'MANO', desc: 'Piccoli tatuaggi sulla mano: calligrafia, fulmine sul pollice e angioletto sul polso.' }),
    sf('/portfolio/tattoo/item-14-cover.webp', 'right', -4.6, 2.6, { title: 'KOI FINITA', desc: 'La koi sulla gamba completata, video a fine lavoro.', video: '/portfolio/tattoo/item-14.mp4', poster: '/portfolio/tattoo/item-14-poster.webp' }),
    sf('/portfolio/tattoo/item-15.webp', 'right', -2.2, 2.6, { title: 'KATANA E GATTO', desc: 'Katana giapponese sullo stinco e sagoma nera di gatto sulla caviglia, due lavori in una foto.' }),
    sf('/portfolio/tattoo/item-16-poster.webp', 'right', 0.2, 2.6, { title: 'TIGRE E DRAGO', desc: 'Sessione video: tigre e drago sulla gamba durante la pulizia a fine lavoro.', video: '/portfolio/tattoo/item-16.mp4', poster: '/portfolio/tattoo/item-16-poster.webp' }),
    sf('/portfolio/tattoo/item-17-poster.webp', 'right', -4.6, 1.35, { title: 'ARTE X ANIMA', desc: 'Sole alato con occhio sul petto, scritta Arte x Anima sopra. Video della sessione.', video: '/portfolio/tattoo/item-17.mp4', poster: '/portfolio/tattoo/item-17-poster.webp' }),
    sf('/portfolio/tattoo/item-18-cover.jpg', 'right', -2.2, 1.35, { title: 'TIGRE — PRIMA SESSIONE', desc: 'Tigre giapponese sulla gamba, prima sessione completata in video.', video: '/portfolio/tattoo/item-18.mp4', poster: '/portfolio/tattoo/item-18-poster.webp' }),
    sf('/portfolio/tattoo/item-20-cover.webp', 'right', -4.6, 0.1, { title: 'SHIELD NERO', desc: 'Blackwork a forma di scudo sul braccio, work in progress in video.', video: '/portfolio/tattoo/item-20.mp4', poster: '/portfolio/tattoo/item-20-poster.webp' }),
    sf('/portfolio/tattoo/item-21-cover.webp', 'right', -2.2, 0.1, { title: 'VOLTO BENDATO FINITO', desc: 'Volto bendato finito sul braccio, video a sessione avanzata.', video: '/portfolio/tattoo/item-21.mp4', poster: '/portfolio/tattoo/item-21-poster.webp' }),
];
// Tutte le immagini (compreso il prima/dopo) su un'unica parete,
// in griglia salon: 7 + 7 + 7 + 6 = 27 cornici verticali intere.
const GRID_X_STEP = 1.5;
const GRID_YS = [2.85, 1.7, 0.55, -0.6];
const GRID_ROW_COUNTS = [7, 7, 7, 6];
const WALL_FRAMES = (() => {
    const items = [
        ...GALLERY_FRAMES,
        ...SIDE_FRAMES.map((s) => {
            const { x, y, wall, z, frame, mat, img, ...rest } = s;
            return rest;
        }),
    ].map((f) => {
        const { x, y, frame, mat, img, ...rest } = f;
        return rest;
    });
    // PRIMA e DOPO del volto bendato (indici 3 e 4) vengono messi
    // uno accanto all'altro nella prima riga, poi il resto segue l'ordine.
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    items.forEach((_, k) => { if (k > 8) order.push(k); });
    const frames = [];
    let i = 0;
    GRID_ROW_COUNTS.forEach((count, r) => {
        for (let c = 0; c < count && i < items.length; c++, i++) {
            frames.push({
                ...items[order[i]],
                x: (c - (count - 1) / 2) * GRID_X_STEP,
                y: GRID_YS[r],
                frame: [1.24, 1.0],
                mat: [1.12, 0.88],
                img: [0.6, 0.82],
            });
        }
    });
    return frames;
})();

// Quadri TikTok in alto alla parete (i loro video erano solo nei pulsanti in basso)
const TT_FRAMES = [
    { id: 'tt01', src: '/portfolio/tiktok-session-realism.webp', x: -2.25 },
    { id: 'tt03', src: '/portfolio/tiktok-seduta-giapponese.webp', x: -0.75 },
    { id: 'tt04', src: '/portfolio/tiktok-dimmi-cosa-vedi.webp', x: 0.75 },
    { id: 'tt05', src: '/portfolio/tiktok-il-lamento.webp', x: 2.25 },
];

const FRAME_W = 2.25;
const FRAME_H = 1.38;
const MAT_W = 2.09;
const MAT_H = 1.195;
const IMG_W = 1.96;
const IMG_H = 1.065;

/**
 * Parete scura da galleria (carbonio caldo) disegnata su canvas:
 * gradiente profondo, pannellature appena accennate, vignetta morbida.
 */
const makeGalleryWallTexture = () => {
    const W = 2048;
    const H = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2c261f');
    grad.addColorStop(0.55, '#211b16');
    grad.addColorStop(1, '#16110d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Grana fine dell'intonaco
    for (let i = 0; i < 2600; i++) {
        const a = Math.random() * 0.05;
        ctx.fillStyle = Math.random() < 0.5 ? `rgba(255,240,210,${a * 0.8})` : `rgba(0,0,0,${a * 1.6})`;
        ctx.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 5, 1 + Math.random() * 3);
    }

    // Pannellature verticali appena accennate + una giunzione orizzontale
    ctx.strokeStyle = 'rgba(220,196,150,0.10)';
    ctx.lineWidth = 2;
    for (let x = 256; x < W; x += 256) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220,196,150,0.07)';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.56);
    ctx.lineTo(W, H * 0.56);
    ctx.stroke();

    // Vignetta morbida ai bordi
    const vig = ctx.createRadialGradient(W / 2, H * 0.45, W * 0.28, W / 2, H * 0.5, W * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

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

/**
 * Quadro in cornice minimalista (nera) con passepartout crema e targhetta
 * in ottone sul bordo inferiore. Click = zoom/dettaglio a schermo intero.
 */
const FramedPrint = ({ texture, x, y, title, onZoom, caption = false, live = false, rotationY = 0, pos, frameW = FRAME_W, frameH = FRAME_H, matW = MAT_W, matH = MAT_H, imgW = IMG_W, imgH = IMG_H, badgeTex = null, videoTagTex = null }) => {
    const badgeRef = useRef(null);
    const { reduced } = useMotion();
    // Badge VIDEO pulsante: si nota subito quali quadri diventano video
    useFrame(({ clock }) => {
        if (badgeRef.current && live) {
            if (reduced) {
                badgeRef.current.scale.set(1, 1, 1);
                return;
            }
            const s = 1 + Math.sin(clock.elapsedTime * 3 + x * 1.7 + y * 2.3) * 0.14;
            badgeRef.current.scale.set(s, s, 1);
        }
    });
    return (
    <group
        position={pos || [x, y, -5.92]}
        rotation={[0, rotationY, 0]}
        onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); onZoom?.(); } }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    >
        <RoundedBox args={[frameW, frameH, 0.08]} radius={0.012} smoothness={3}>
            <meshStandardMaterial color="#16120e" metalness={0.15} roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[matW, matH]} />
            <meshStandardMaterial color="#ece2cf" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0, 0.052]}>
            <planeGeometry args={[imgW, imgH]} />
            <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        {live && badgeTex && (
            <mesh ref={badgeRef} position={[frameW / 2 - 0.03, frameH / 2 - 0.03, 0.06]}>
                <planeGeometry args={[0.19, 0.19]} />
                <meshBasicMaterial map={badgeTex} transparent toneMapped={false} />
            </mesh>
        )}
        {/* Targhetta: rossa "▶ VIDEO" per i quadri con video, ottone per gli altri */}
        {live && videoTagTex ? (
            <mesh position={[0, -frameH / 2 + 0.055, 0.055]}>
                <planeGeometry args={[0.44, 0.1]} />
                <meshBasicMaterial map={videoTagTex} transparent toneMapped={false} />
            </mesh>
        ) : (
            <mesh position={[0, -frameH / 2 + 0.055, 0.05]}>
                <boxGeometry args={[0.34, 0.045, 0.012]} />
                <meshStandardMaterial color="#b08d4f" metalness={0.85} roughness={0.35} />
            </mesh>
        )}
        {/* Didascalia sotto la cornice (solo dove c'è spazio: fila bassa) */}
        {caption && (
            <Html position={[0, -frameH / 2 - 0.24, 0.1]} center distanceFactor={3.5} occlude={false}>
                <div style={captionStyle}>{title}</div>
            </Html>
        )}
    </group>
    );
};

// Catalogo video dell'evidenza Instagram "tattoo" (usato dalla telecamera live)

/** Badge rotondo rosso con triangolo play: marca i quadri che diventano video. */
const makePlayBadgeTexture = () => {
    const S = 256;
    const canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d92b21';
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, 103, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(102, 80);
    ctx.lineTo(102, 176);
    ctx.lineTo(182, 128);
    ctx.closePath();
    ctx.fill();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
};

/** Targhetta rossa "▶ VIDEO" al posto della targhetta in ottone sui quadri video. */
const makeVideoTagTexture = () => {
    const W = 512;
    const H = 112;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#8e231b');
    grad.addColorStop(1, '#5c130e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(4, 4, W - 8, H - 8, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 200, 122, 0.9)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#f7ead2';
    ctx.font = "700 52px Arial, sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ VIDEO', W / 2, H / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
};

/** Targhetta frontale della pila: titolo del video ben leggibile, fondo scuro e filetto oro. */
const makeTitlePlateTexture = (title, accent = '#a63a2e') => {
    const W = 512;
    const H = 112;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#171310';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c9a35c';
    ctx.lineWidth = 4;
    ctx.strokeRect(7, 7, W - 14, H - 14);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 18, H);
    ctx.fillStyle = '#e8c87a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 44;
    ctx.font = `700 ${size}px Arial, sans-serif`;
    while (ctx.measureText(title).width > 420 && size > 20) {
        size -= 3;
        ctx.font = `700 ${size}px Arial, sans-serif`;
    }
    ctx.fillText(title, W / 2 + 9, H / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
};

const HL_VIDEO_INFO = {
    hl03: { title: 'SPADA', description: "Sessione in video: spada e angeli sull'avambraccio, pulizia a fine lavoro.", video: '/portfolio/tattoo/item-03.mp4', poster: '/portfolio/tattoo/item-03-poster.webp' },
    hl04: { title: 'NOMI', description: 'Scritta in corsivo con i nomi Luca, Roberto e Manuel, video della sessione.', video: '/portfolio/tattoo/item-04.mp4', poster: '/portfolio/tattoo/item-04-poster.webp' },
    hl08: { title: 'CORONA', description: 'Corona sul braccio, video a fine sessione.', video: '/portfolio/tattoo/item-08.mp4', poster: '/portfolio/tattoo/item-08-poster.webp' },
    hl14: { title: 'KOI FINITA', description: 'La koi sulla gamba completata, video a fine lavoro.', video: '/portfolio/tattoo/item-14.mp4', poster: '/portfolio/tattoo/item-14-poster.webp' },
    hl16: { title: 'TIGRE E DRAGO', description: 'Sessione video: tigre e drago sulla gamba durante la pulizia a fine lavoro.', video: '/portfolio/tattoo/item-16.mp4', poster: '/portfolio/tattoo/item-16-poster.webp' },
    hl17: { title: 'ARTE X ANIMA', description: 'Sole alato con occhio sul petto, scritta Arte x Anima sopra. Video della sessione.', video: '/portfolio/tattoo/item-17.mp4', poster: '/portfolio/tattoo/item-17-poster.webp' },
    hl18: { title: 'TIGRE — PRIMA SESSIONE', description: 'Tigre giapponese sulla gamba, prima sessione completata in video.', video: '/portfolio/tattoo/item-18.mp4', poster: '/portfolio/tattoo/item-18-poster.webp' },
    hl19: { title: 'CYBERSIGIL BRACCIO', description: 'Linee cybersigil sul braccio, video del lavoro in corso.', video: '/portfolio/tattoo/item-19.mp4', poster: '/portfolio/tattoo/item-19-poster.webp' },
    hl20: { title: 'SHIELD NERO', description: 'Blackwork a forma di scudo sul braccio, work in progress in video.', video: '/portfolio/tattoo/item-20.mp4', poster: '/portfolio/tattoo/item-20-poster.webp' },
    hl21: { title: 'VOLTO BENDATO FINITO', description: 'Volto bendato finito sul braccio, video a sessione avanzata.', video: '/portfolio/tattoo/item-21.mp4', poster: '/portfolio/tattoo/item-21-poster.webp' },
};
// Tutti i video del sito per id (Instagram + TikTok + evidenza tattoo)
const ALL_VIDEOS_BY_ID = {};
[...FALLBACK_PROJECTS, ...TIKTOK_PROJECTS].forEach((p) => { if (p.video) ALL_VIDEOS_BY_ID[p.id] = p; });
Object.entries(HL_VIDEO_INFO).forEach(([id, v]) => { ALL_VIDEOS_BY_ID[id] = v; });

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
    { from: [0, 4.1, -3.2], to: [0, 3.9, -5.9], intensity: 22, angle: 0.5 },
    { from: [-3.6, 3.3, -2.2], to: [-2.4, 2.4, -5.9] },
    { from: [3.6, 3.3, -2.2], to: [2.4, 2.4, -5.9] },
    { from: [-3.6, 2.1, -2.2], to: [-2.4, 0.1, -5.9], intensity: 24 },
    { from: [3.6, 2.1, -2.2], to: [2.4, 0.1, -5.9], intensity: 24 },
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

const CAMERA_POS = [1.7, -1.25, -2.75];   // più vicina allo schermo centrale, fuori dal centro visivo
const CAMERA_YAW = 0.5; // obiettivo (locale -z) puntato al riquadro proiettato al centro dei quadri
const PROJECTOR_SCREEN = [0, 1.12, -5.84];

/** Cinepresa che proietta il video scelto dal visitatore direttamente sulla parete. */
const BroadcastCamera = ({ selected }) => {
    const { reduced } = useMotion();
    const videoRef = useRef(null);
    const textureRef = useRef(null);
    const [ready, setReady] = useState(false);
    const placeholder = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 768;
        c.height = 1024;
        const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 0, 1024);
        g.addColorStop(0, '#1c1712');
        g.addColorStop(1, '#080706');
        x.fillStyle = g;
        x.fillRect(0, 0, 768, 1024);
        x.strokeStyle = '#6a5334';
        x.lineWidth = 6;
        x.strokeRect(26, 26, 716, 972);
        x.textAlign = 'center';
        x.fillStyle = '#c9a35c';
        x.font = '600 58px Georgia, serif';
        x.fillText('BOLLY INK', 384, 120);
        x.fillStyle = 'rgba(242,234,217,0.72)';
        x.font = '500 32px Inter, sans-serif';
        x.fillText('LIVE', 384, 500);
        x.fillText('SCEGLI UN QUADRO', 384, 552);
        x.fillText('COL PALLINO ROSSO', 384, 596);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }, []);

    useEffect(() => {
        const v = document.createElement('video');
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.crossOrigin = 'anonymous';
        v.setAttribute('playsinline', '');
        videoRef.current = v;
        const tex = new THREE.VideoTexture(v);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        textureRef.current = tex;
        setReady(true);
        return () => {
            v.pause();
            v.removeAttribute('src');
            v.load();
            tex.dispose();
            placeholder.dispose();
        };
    }, [placeholder]);

    useEffect(() => {
        const v = videoRef.current;
        if (!v) return;
        if (selected?.src) {
            if (v.getAttribute('src') !== selected.src) {
                v.src = selected.src;
                v.load();
            }
            v.play().catch(() => {});
        } else {
            v.pause();
            v.removeAttribute('src');
            v.load();
        }
    }, [selected]);

    const [stillTex, setStillTex] = useState(null);
    const screenMatRef = useRef(null);

    // Immagine fissa (quadro senza video): caricata per lo schermo centrale
    useEffect(() => {
        if (selected?.src || !selected?.image) { setStillTex(null); return undefined; }
        let alive = true;
        let tex = null;
        new THREE.TextureLoader().loadAsync(selected.image).then((loaded) => {
            if (!alive) { loaded.dispose(); return; }
            tex = loaded;
            loaded.colorSpace = THREE.SRGBColorSpace;
            loaded.anisotropy = 8;
            setStillTex(loaded);
        }).catch(() => {});
        return () => { alive = false; if (tex) tex.dispose(); };
    }, [selected]);

    // Dissolvenza all'arrivo di un nuovo contenuto sullo schermo
    useEffect(() => {
        if (screenMatRef.current) screenMatRef.current.opacity = 0.15;
    }, [selected]);

    const screenTex = selected?.src && ready && textureRef.current ? textureRef.current : (stillTex || placeholder);

    useFrame(({ clock }, delta) => {
        if (screenMatRef.current) {
            const m = screenMatRef.current;
            m.opacity += (0.96 - m.opacity) * Math.min(1, delta * 3.5);
        }
        // Ken Burns: zoom lento e panoramica dolce per le immagini fisse
        // (disattivato con "riduci animazioni": immagine ferma e centrata)
        if (stillTex && !selected?.src) {
            if (reduced) {
                stillTex.repeat.set(1, 1);
                stillTex.offset.set(0, 0);
                return;
            }
            const t = clock.elapsedTime;
            const cycle = 0.5 - 0.5 * Math.cos(t * 0.22);
            const rep = 1 - cycle * 0.2;
            stillTex.repeat.set(rep, rep);
            stillTex.offset.set(
                (1 - rep) / 2 + Math.sin(t * 0.17) * (1 - rep) * 0.35,
                (1 - rep) / 2 + Math.cos(t * 0.13) * (1 - rep) * 0.3
            );
        }
    });
    const legs = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    // Fascio di proiezione: dalla lente (ruotata con la cinepresa) al riquadro sul muro
    const lensVec = new THREE.Vector3(0, 1.17, -0.34).applyAxisAngle(new THREE.Vector3(0, 1, 0), CAMERA_YAW);
    const lens = [CAMERA_POS[0] + lensVec.x, CAMERA_POS[1] + lensVec.y, CAMERA_POS[2] + lensVec.z];
    const target = PROJECTOR_SCREEN;
    const lightTarget = useMemo(() => new THREE.Object3D(), []);
    const beamDir = new THREE.Vector3(target[0] - lens[0], target[1] - lens[1], target[2] - lens[2]);
    const beamLen = beamDir.length();
    const beamMid = new THREE.Vector3((lens[0] + target[0]) / 2, (lens[1] + target[1]) / 2, (lens[2] + target[2]) / 2);
    const beamQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDir.clone().normalize());

    return (
        <group>
            {/* Cinepresa moderna e compatta su treppiede slim */}
            <group position={CAMERA_POS} rotation={[0, CAMERA_YAW, 0]}>
                {/* Colonna centrale */}
                <mesh position={[0, 0.52, 0]}>
                    <cylinderGeometry args={[0.014, 0.02, 0.96, 12]} />
                    <meshStandardMaterial color="#2a2a2a" metalness={0.65} roughness={0.42} />
                </mesh>
                {/* Gambe sottili */}
                {legs.map((a, i) => (
                    <mesh key={i} position={[Math.sin(a) * 0.16, 0.42, Math.cos(a) * 0.16]}
                        rotation={[Math.cos(a) * 0.26, 0, -Math.sin(a) * 0.26]}>
                        <cylinderGeometry args={[0.01, 0.014, 0.78, 8]} />
                        <meshStandardMaterial color="#232323" metalness={0.65} roughness={0.45} />
                    </mesh>
                ))}
                {/* Rotelle montate sul corpo macchina, collegate con un asse */}
                {[-1, 1].map((s) => (
                    <group key={`reel${s}`} position={[s * 0.255, 1.12, 0.02]}>
                        {/* Asse di collegamento al corpo */}
                        <mesh position={[-s * 0.045, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                            <cylinderGeometry args={[0.014, 0.014, 0.09, 8]} />
                            <meshStandardMaterial color="#8d8a82" metalness={0.8} roughness={0.3} />
                        </mesh>
                        <group rotation={[0, 0, Math.PI / 2]}>
                            {/* Disco */}
                            <mesh>
                                <cylinderGeometry args={[0.105, 0.105, 0.028, 24]} />
                                <meshStandardMaterial color="#1f1f1f" metalness={0.5} roughness={0.45} />
                            </mesh>
                            {/* Fori */}
                            {[0, 1, 2, 3, 4, 5].map((k) => {
                                const a = (k / 6) * Math.PI * 2;
                                return (
                                    <mesh key={k} position={[Math.cos(a) * 0.066, 0, Math.sin(a) * 0.066]}>
                                        <cylinderGeometry args={[0.02, 0.02, 0.032, 8]} />
                                        <meshStandardMaterial color="#0d0d0d" metalness={0.4} roughness={0.6} />
                                    </mesh>
                                );
                            })}
                            {/* Mozzo in ottone */}
                            <mesh position={[0, 0.018, 0]}>
                                <cylinderGeometry args={[0.028, 0.028, 0.016, 12]} />
                                <meshStandardMaterial color="#c9a35c" metalness={0.85} roughness={0.3} />
                            </mesh>
                        </group>
                    </group>
                ))}
                {/* Testa a sfera e piastra */}
                <mesh position={[0, 1.0, 0]}>
                    <sphereGeometry args={[0.065, 16, 12]} />
                    <meshStandardMaterial color="#1c1c1c" metalness={0.7} roughness={0.35} />
                </mesh>
                <mesh position={[0, 1.055, 0]}>
                    <boxGeometry args={[0.15, 0.018, 0.13]} />
                    <meshStandardMaterial color="#c9a35c" metalness={0.8} roughness={0.3} />
                </mesh>
                {/* Corpo macchina compatto */}
                <RoundedBox position={[0, 1.17, 0]} args={[0.38, 0.21, 0.28]} radius={0.014} smoothness={4}>
                    <meshStandardMaterial color="#1e1e1e" metalness={0.5} roughness={0.4} />
                </RoundedBox>
                {/* Filo ottone sul frontale */}
                <mesh position={[0, 1.17, -0.142]}>
                    <boxGeometry args={[0.38, 0.024, 0.004]} />
                    <meshStandardMaterial color="#c9a35c" metalness={0.8} roughness={0.3} />
                </mesh>
                {/* Maniglia superiore */}
                <mesh position={[0, 1.3, 0.02]}>
                    <boxGeometry args={[0.18, 0.03, 0.07]} />
                    <meshStandardMaterial color="#2a2a2a" metalness={0.6} roughness={0.4} />
                </mesh>
                {[-0.06, 0.06].map((x) => (
                    <mesh key={x} position={[x, 1.275, 0.02]}>
                        <boxGeometry args={[0.022, 0.045, 0.022]} />
                        <meshStandardMaterial color="#2a2a2a" metalness={0.6} roughness={0.4} />
                    </mesh>
                ))}
                {/* Monitor laterale pieghevole */}
                <mesh position={[0.21, 1.18, 0.01]} rotation={[0, -0.5, 0]}>
                    <boxGeometry args={[0.012, 0.13, 0.16]} />
                    <meshStandardMaterial color="#101010" metalness={0.4} roughness={0.5} />
                </mesh>
                <mesh position={[0.217, 1.18, 0.01]} rotation={[0, -0.5, 0]}>
                    <planeGeometry args={[0.13, 0.1]} />
                    <meshBasicMaterial color={selected?.src ? '#1b2c38' : '#0b0d10'} toneMapped={false} />
                </mesh>
                {/* Obiettivo corto con ghiera ottone */}
                <mesh position={[0, 1.17, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.07, 0.085, 0.18, 24]} />
                    <meshStandardMaterial color="#141414" metalness={0.6} roughness={0.35} />
                </mesh>
                <mesh position={[0, 1.17, -0.315]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.08, 0.08, 0.028, 24]} />
                    <meshStandardMaterial color="#c9a35c" metalness={0.85} roughness={0.28} />
                </mesh>
                <mesh position={[0, 1.17, -0.332]} rotation={[Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.06, 24]} />
                    <meshBasicMaterial color={selected?.src ? '#123047' : '#0a0a0c'} toneMapped={false} />
                </mesh>
                {/* Spia di registrazione */}
                <mesh position={[0.17, 1.26, -0.12]}>
                    <sphereGeometry args={[0.016, 10, 8]} />
                    <meshBasicMaterial color={selected?.src ? '#ff3b2f' : '#5a2a26'} toneMapped={false} />
                </mesh>
                <Html position={[0, 1.5, 0]} center distanceFactor={4}>
                    <div style={liveLabelStyle}>CAM 1 {selected?.src ? '● LIVE' : 'STANDBY'}</div>
                </Html>
            </group>

            {/* Fascio sottile della cinepresa verso il muro */}
            <mesh position={beamMid.toArray()} quaternion={beamQuat}>
                <coneGeometry args={[0.55, beamLen, 24, 1, true]} />
                <meshBasicMaterial color="#fff6e2" transparent opacity={selected?.src ? 0.12 : 0.05} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
            <primitive object={lightTarget} position={target} />
            <spotLight position={lens} target={lightTarget} angle={0.5} penumbra={0.8} intensity={selected?.src ? 18 : 5} color="#fff1d2" distance={beamLen + 1.5} />

            {/* Video scelto proiettato sulla parete, al centro dei quadri */}
            <mesh position={PROJECTOR_SCREEN}>
                <planeGeometry args={[1.42, 2.05]} />
                <meshBasicMaterial ref={screenMatRef} map={screenTex} toneMapped={false} transparent opacity={0.96} />
            </mesh>
            {/* Cornice luminosa del riquadro proiettato */}
            <mesh position={[PROJECTOR_SCREEN[0], PROJECTOR_SCREEN[1], PROJECTOR_SCREEN[2] - 0.008]}>
                <planeGeometry args={[1.52, 2.15]} />
                <meshBasicMaterial color="#201810" toneMapped={false} />
            </mesh>
            <Html position={[PROJECTOR_SCREEN[0], 0.32, PROJECTOR_SCREEN[2] + 0.02]} center distanceFactor={4}>
                <div style={liveLabelStyle}>{selected?.title || 'IN PROIEZIONE · SCEGLI UN QUADRO'}</div>
            </Html>
        </group>
    );
};

/** Pelle marrone consumata vintage: grana, scoloriture e graffi su canvas. */
const makeVintageLeatherTexture = () => {
    const S = 512;
    const canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#6a4530');
    g.addColorStop(0.5, '#8a5a3c');
    g.addColorStop(1, '#5a3a28');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // grana della pelle
    for (let i = 0; i < 4200; i++) {
        const x = Math.random() * S;
        const y = Math.random() * S;
        const a = Math.random() * 0.09;
        ctx.fillStyle = Math.random() < 0.5 ? `rgba(255,220,180,${a})` : `rgba(20,10,5,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.6 + Math.random() * 2.4, 0, Math.PI * 2);
        ctx.fill();
    }
    // scoloriture (usura) e graffi
    for (let i = 0; i < 26; i++) {
        const x = Math.random() * S;
        const y = Math.random() * S;
        const r = 12 + Math.random() * 40;
        const f = ctx.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, 'rgba(200,160,110,0.16)');
        f.addColorStop(1, 'rgba(200,160,110,0)');
        ctx.fillStyle = f;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 60; i++) {
        ctx.strokeStyle = `rgba(28,14,7,${0.08 + Math.random() * 0.16})`;
        ctx.lineWidth = 0.7 + Math.random() * 1.2;
        const x = Math.random() * S;
        const y = Math.random() * S;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (Math.random() - 0.5) * 38, y + (Math.random() - 0.5) * 16);
        ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    tex.anisotropy = 4;
    return tex;
};

/** Salottino compatto al centro, girato verso i quadri, pelle marrone vintage. */
const LoungeSofa = () => {
    const leather = useMemo(makeVintageLeatherTexture, []);
    const { camera, controls } = useThree();
    // Spostabile col drag sul pavimento e ruotabile a 360°:
    // Alt+drag o tasto destro, torsione a due dita sul touch, pulsanti ⟲⟳ in overlay.
    const [pos, setPos] = useState([0, -1.25, -4.6]);
    const posRef = useRef([0, -1.25, -4.6]);
    const [yaw, setYaw] = useState(Math.PI);
    const yawRef = useRef(Math.PI);
    const dragRef = useRef(null);
    const rotDirRef = useRef(0);
    const pointersRef = useRef(new Map());
    const floorPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.25), []);
    const raycaster = useMemo(() => new THREE.Raycaster(), []);

    const applyYaw = (v) => { yawRef.current = v; setYaw(v); };
    const applyPos = (p) => { posRef.current = p; setPos(p); };

    useFrame((_, delta) => {
        if (rotDirRef.current) applyYaw(yawRef.current + rotDirRef.current * delta * 1.4);
    });
    useEffect(() => {
        const onRot = (e) => { rotDirRef.current = e.detail || 0; };
        window.addEventListener('bolly:sofa-rot', onRot);
        return () => window.removeEventListener('bolly:sofa-rot', onRot);
    }, []);

    const pointerToFloor = (clientX, clientY) => {
        const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hit = new THREE.Vector3();
        return raycaster.ray.intersectPlane(floorPlane, hit) ? hit : null;
    };
    const endDrag = () => {
        dragRef.current = null;
        pointersRef.current.clear();
        if (controls) controls.enabled = true;
        document.body.style.cursor = 'auto';
    };
    const onDown = (e) => {
        e.stopPropagation();
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (controls) controls.enabled = false;
        document.body.style.cursor = 'grabbing';
        if (pointersRef.current.size >= 2) {
            const [p1, p2] = [...pointersRef.current.values()];
            dragRef.current = { mode: 'twist', lastAngle: Math.atan2(p2.y - p1.y, p2.x - p1.x) };
            return;
        }
        if (e.altKey || e.button === 2) {
            dragRef.current = { mode: 'rotate', startX: e.clientX, startYaw: yawRef.current };
            return;
        }
        const hit = pointerToFloor(e.clientX, e.clientY);
        if (!hit) { endDrag(); return; }
        dragRef.current = { mode: 'move', offsetX: posRef.current[0] - hit.x, offsetZ: posRef.current[2] - hit.z };
    };
    useEffect(() => {
        const angleDiff = (a, b) => {
            let d = a - b;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            return d;
        };
        const onMove = (ev) => {
            if (pointersRef.current.has(ev.pointerId)) {
                pointersRef.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
            }
            const d = dragRef.current;
            if (!d) return;
            if (d.mode === 'twist') {
                const pts = [...pointersRef.current.values()];
                if (pts.length < 2) return;
                const ang = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
                applyYaw(yawRef.current + angleDiff(ang, d.lastAngle));
                d.lastAngle = ang;
            } else if (d.mode === 'rotate') {
                applyYaw(d.startYaw + (ev.clientX - d.startX) * 0.01);
            } else if (d.mode === 'move') {
                const hit = pointerToFloor(ev.clientX, ev.clientY);
                if (!hit) return;
                applyPos([
                    Math.max(-3.2, Math.min(3.2, hit.x + d.offsetX)),
                    -1.25,
                    Math.max(-5.2, Math.min(-1.6, hit.z + d.offsetZ)),
                ]);
            }
        };
        const onUp = (ev) => {
            pointersRef.current.delete(ev.pointerId);
            if (!dragRef.current) return;
            if (pointersRef.current.size >= 2) {
                const pts = [...pointersRef.current.values()];
                dragRef.current = { mode: 'twist', lastAngle: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) };
                return;
            }
            if (pointersRef.current.size === 1 && dragRef.current.mode === 'twist') {
                const [p] = [...pointersRef.current.values()];
                const hit = pointerToFloor(p.x, p.y);
                dragRef.current = hit
                    ? { mode: 'move', offsetX: posRef.current[0] - hit.x, offsetZ: posRef.current[2] - hit.z }
                    : null;
                return;
            }
            endDrag();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [camera, controls, raycaster, floorPlane]);
    return (
        <group
            position={pos}
            rotation={[0, yaw, 0]}
            onPointerDown={onDown}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'grab'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        >
            {/* Base */}
            <RoundedBox position={[0, 0.23, 0]} args={[1.72, 0.32, 0.78]} radius={0.06} smoothness={4}>
                <meshStandardMaterial map={leather} color="#8a5a3c" roughness={0.85} />
            </RoundedBox>
            {/* Seduta */}
            <RoundedBox position={[0, 0.44, 0.02]} args={[1.6, 0.16, 0.7]} radius={0.05} smoothness={4}>
                <meshStandardMaterial map={leather} color="#966347" roughness={0.88} />
            </RoundedBox>
            {/* Schienale (lato parete: dietro, verso -z) */}
            <RoundedBox position={[0, 0.66, -0.33]} args={[1.68, 0.54, 0.16]} radius={0.05} smoothness={4}>
                <meshStandardMaterial map={leather} color="#7c5137" roughness={0.86} />
            </RoundedBox>
            {/* Braccioli */}
            {[-1, 1].map((s) => (
                <RoundedBox key={s} position={[s * 0.81, 0.5, 0.02]} args={[0.16, 0.4, 0.72]} radius={0.05} smoothness={4}>
                    <meshStandardMaterial map={leather} color="#7c5137" roughness={0.86} />
                </RoundedBox>
            ))}
            {/* Filetto in ottone lungo la base */}
            {[-0.79, 0.79].map((x) => (
                <mesh key={`trim-v${x}`} position={[x, 0.075, 0]}>
                    <boxGeometry args={[0.018, 0.018, 0.72]} />
                    <meshStandardMaterial color="#c9a35c" metalness={0.85} roughness={0.3} />
                </mesh>
            ))}
            <mesh position={[0, 0.075, 0.385]}>
                <boxGeometry args={[1.58, 0.018, 0.018]} />
                <meshStandardMaterial color="#c9a35c" metalness={0.85} roughness={0.3} />
            </mesh>

            {/* Cuciture a canali sullo schienale (effetto pelle imbottita) */}
            {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => (
                <mesh key={`seam${x}`} position={[x, 0.66, -0.246]}>
                    <boxGeometry args={[0.012, 0.44, 0.012]} />
                    <meshStandardMaterial map={leather} color="#5c3824" roughness={0.92} />
                </mesh>
            ))}
            {[-0.42, 0, 0.42].map((x) => (
                <mesh key={`button${x}`} position={[x, 0.6, -0.244]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.018, 0.018, 0.012, 12]} />
                    <meshStandardMaterial color="#4c2d1d" roughness={0.7} />
                </mesh>
            ))}

            {/* Cuciture della seduta */}
            {[-0.42, 0, 0.42].map((x) => (
                <mesh key={`seatseam${x}`} position={[x, 0.505, 0.02]}>
                    <boxGeometry args={[0.01, 0.008, 0.62]} />
                    <meshStandardMaterial color="#5c3824" roughness={0.9} />
                </mesh>
            ))}

            {/* Cuscino centrale consumato */}
            <RoundedBox position={[0, 0.6, -0.2]} args={[0.56, 0.34, 0.12]} radius={0.04} smoothness={4}>
                <meshStandardMaterial map={leather} color="#a06c4b" roughness={0.9} />
            </RoundedBox>
            <mesh position={[0, 0.6, -0.262]}>
                <torusGeometry args={[0.02, 0.0025, 6, 16]} />
                <meshStandardMaterial color="#c9a35c" metalness={0.8} roughness={0.35} />
            </mesh>
            {/* Cuscini d'arredo: inchiostro e ottone */}
            <RoundedBox position={[-0.5, 0.565, -0.14]} rotation={[0.08, 0.16, 0.14]} args={[0.34, 0.32, 0.1]} radius={0.045} smoothness={4}>
                <meshStandardMaterial color="#1d1c22" roughness={0.88} />
            </RoundedBox>
            <RoundedBox position={[0.5, 0.56, -0.15]} rotation={[0.06, -0.14, -0.1]} args={[0.32, 0.3, 0.1]} radius={0.045} smoothness={4}>
                <meshStandardMaterial color="#b98f4f" roughness={0.9} />
            </RoundedBox>
            {/* Retro imbottito: canali, bottoni e borchie in ottone (visibili dalla sala) */}
            {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => (
                <mesh key={`backseam${x}`} position={[x, 0.66, -0.416]}>
                    <boxGeometry args={[0.014, 0.44, 0.012]} />
                    <meshStandardMaterial map={leather} color="#5c3824" roughness={0.92} />
                </mesh>
            ))}
            {[-0.42, -0.21, 0, 0.21, 0.42].map((x) => (
                <mesh key={`backstud${x}`} position={[x, 0.86, -0.419]}>
                    <sphereGeometry args={[0.011, 10, 10]} />
                    <meshStandardMaterial color="#c9a35c" metalness={0.9} roughness={0.25} />
                </mesh>
            ))}
            {[-0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72].map((x) => (
                <mesh key={`backtrim${x}`} position={[x, 0.43, -0.418]}>
                    <sphereGeometry args={[0.009, 8, 8]} />
                    <meshStandardMaterial color="#c9a35c" metalness={0.9} roughness={0.3} />
                </mesh>
            ))}
            {/* Plaid piegato sullo schienale */}
            <group position={[0.28, 0.935, -0.33]}>
                <RoundedBox args={[0.46, 0.045, 0.24]} radius={0.02} smoothness={3}>
                    <meshStandardMaterial color="#2c3340" roughness={0.95} />
                </RoundedBox>
                <RoundedBox position={[0, -0.12, -0.105]} args={[0.46, 0.28, 0.03]} radius={0.012} smoothness={3}>
                    <meshStandardMaterial color="#2c3340" roughness={0.95} />
                </RoundedBox>
                {[-0.15, 0, 0.15].map((x) => (
                    <mesh key={`plaidstripe${x}`} position={[x, -0.12, -0.122]}>
                        <boxGeometry args={[0.035, 0.28, 0.006]} />
                        <meshStandardMaterial color="#c9a35c" roughness={0.7} />
                    </mesh>
                ))}
            </group>
            {/* Rotolo di pelle appoggiato al bracciolo */}
            <mesh position={[0.86, 0.44, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.085, 0.085, 0.5, 20]} />
                <meshStandardMaterial map={leather} color="#8a5a3c" roughness={0.85} />
            </mesh>
            {/* Piedini in metallo nero */}
            {[[-0.66, 0.26], [0.66, 0.26], [-0.66, -0.26], [0.66, -0.26]].map(([x, z], i) => (
                <mesh key={i} position={[x, 0.05, z]}>
                    <cylinderGeometry args={[0.03, 0.024, 0.1, 10]} />
                    <meshStandardMaterial color="#171717" metalness={0.8} roughness={0.35} />
                </mesh>
            ))}
        </group>
    );
};

const GalleryRoom = () => {
    // Quadri in galleria: Geisha e Teschio rimossi (restano nel Corridoio);
    // la fila bassa TikTok non è più incorniciata (i video restano nei pulsanti).
    const wallTextures = useTexture(WALL_FRAMES.map((f) => f.src));
    wallTextures.forEach((tex) => { if (tex) tex.colorSpace = THREE.SRGBColorSpace; });
    const ttTextures = useTexture(TT_FRAMES.map((f) => f.src));
    ttTextures.forEach((tex) => { if (tex) tex.colorSpace = THREE.SRGBColorSpace; });
    const badgeTex = useMemo(makePlayBadgeTexture, []);
    const videoTagTex = useMemo(makeVideoTagTexture, []);

    const wallTex = useMemo(makeGalleryWallTexture, []);
    const woodTex = useMemo(makeWoodTexture, []);

    const [bulbsOn, setBulbsOn] = useState([true, true, true]);
    const toggleBulb = (i) => setBulbsOn((b) => b.map((v, k) => (k === i ? !v : v)));
    const [spotsOn, setSpotsOn] = useState([true, true, true, true, true]);
    const toggleSpot = (i) => setSpotsOn((s) => s.map((v, k) => (k === i ? !v : v)));
    const [broadcast, setBroadcast] = useState(null);

    useEffect(() => {
        const onSelect = (e) => setBroadcast(e.detail || null);
        window.addEventListener('bolly:select-video', onSelect);
        return () => window.removeEventListener('bolly:select-video', onSelect);
    }, []);

    return (
        <group>
            {/* Pavimento in legno */}
            <mesh position={[0, -1.25, -3]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[16, 12]} />
                <meshStandardMaterial map={woodTex} roughness={0.82} />
            </mesh>

            {/* Salottino al centro, davanti alla parete dei quadri */}
            <LoungeSofa />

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

            {/* Pareti laterali chiare in intonaco neutro */}
            <mesh position={[-8, 1.2, -2.5]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[10, 8]} />
                <meshStandardMaterial color="#d7ccb9" roughness={0.95} />
            </mesh>
            <mesh position={[8, 1.2, -2.5]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[10, 8]} />
                <meshStandardMaterial color="#d7ccb9" roughness={0.95} />
            </mesh>

            {/* Parete scura con la scritta e tutti i quadri */}
            <mesh position={[0, 1.2, -6]}>
                <planeGeometry args={[16, 8]} />
                <meshStandardMaterial map={wallTex} roughness={0.95} />
            </mesh>

            {/* Unica parete con tutte le immagini, compreso il prima/dopo */}
            {WALL_FRAMES.map((f, i) => {
                const project = FALLBACK_PROJECTS.find((p) => p.id === f.projId) || TIKTOK_PROJECTS.find((p) => p.id === f.tiktokId);
                const detail = {
                    src: f.src,
                    title: f.detailTitle || f.title || project?.title,
                    description: f.desc || project?.description,
                    video: f.video || project?.video,
                    poster: f.poster || project?.poster,
                };
                return (
                    <FramedPrint
                        key={f.src}
                        texture={wallTextures[i]}
                        title={f.title || f.captionLabel || (project ? project.title : '')}
                        caption={!!f.captionLabel}
                        live={!!detail.video}
                        badgeTex={badgeTex}
                        videoTagTex={videoTagTex}
                        onZoom={() => {
                            // Ogni quadro va allo schermo centrale: video se esiste,
                            // altrimenti immagine fissa animata (Ken Burns)
                            setBroadcast({ src: detail.video || null, image: detail.src, poster: detail.poster || detail.src, title: detail.title, description: detail.description });
                        }}
                        x={f.x}
                        y={f.y}
                        frameW={f.frame[0]}
                        frameH={f.frame[1]}
                        matW={f.mat[0]}
                        matH={f.mat[1]}
                        imgW={f.img[0]}
                        imgH={f.img[1]}
                    />
                );
            })}

            {/* Quadri TikTok in alto: diventano video sullo schermo centrale */}
            {TT_FRAMES.map((f, i) => {
                const project = TIKTOK_PROJECTS.find((p) => p.id === f.id);
                return (
                    <FramedPrint
                        key={f.id}
                        texture={ttTextures[i]}
                        title={project.title}
                        live
                        badgeTex={badgeTex}
                        videoTagTex={videoTagTex}
                        onZoom={() => setBroadcast({ src: project.video, poster: project.poster || project.front, title: project.title, description: project.description })}
                        x={f.x}
                        y={3.95}
                        frameW={1.24}
                        frameH={1.0}
                        matW={1.12}
                        matH={0.88}
                        imgW={0.6}
                        imgH={0.82}
                    />
                );
            })}

            {/* Telecamera live: trasmette il video scelto dal visitatore */}
            <BroadcastCamera selected={broadcast} />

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

const liveLabelStyle = {
    color: '#f2ead9',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontWeight: 600,
    letterSpacing: '0.16em',
    fontSize: '11px',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    textShadow: '0 1px 6px rgba(0, 0, 0, 0.85)',
};

const captionStyle = {
    color: 'rgba(74, 58, 38, 0.92)',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontWeight: 600,
    letterSpacing: '0.22em',
    fontSize: '12px',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    textShadow: '0 1px 4px rgba(255, 250, 238, 0.45)',
};

export { GalleryRoom };
