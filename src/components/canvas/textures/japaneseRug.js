import * as THREE from 'three';

/**
 * Tappeto in stile giapponese (irezumi) disegnato su canvas.
 *
 * Varianti:
 * - 'kiku'     : sole rosso + crisantemo centrale + seigaiha in basso
 * - 'seigaiha' : campo intero a onde + sole rosso + sakura
 *
 * @param {{ width?: number, height?: number, variant?: 'kiku' | 'seigaiha' }} [opts]
 * @returns {THREE.CanvasTexture}
 */
export function createJapaneseRugTexture({ width = 640, height = 880, variant = 'kiku' } = {}) {
    const w = width;
    const h = height;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const INDIGO = '#232a3d';
    const CREAM = '#e9ddc4';
    const RED = '#a3322c';
    const GOLD = '#c9a35c';

    // Fattori di scala rispetto alla composizione originale 640×880
    const sx = w / 640;
    const sy = h / 880;
    const s = Math.min(sx, sy);

    // Fondo indaco con gradiente
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1c2234');
    bg.addColorStop(0.5, INDIGO);
    bg.addColorStop(1, '#1a2030');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Bordi (ordine dei colori invertito nella variante seigaiha)
    const outerColor = variant === 'seigaiha' ? RED : CREAM;
    const innerColor = variant === 'seigaiha' ? CREAM : RED;
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 14 * s;
    ctx.strokeRect(12 * s, 12 * s, w - 24 * s, h - 24 * s);
    ctx.strokeStyle = innerColor;
    ctx.lineWidth = 10 * s;
    ctx.strokeRect(34 * s, 34 * s, w - 68 * s, h - 68 * s);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3 * s;
    ctx.strokeRect(50 * s, 50 * s, w - 100 * s, h - 100 * s);

    if (variant === 'seigaiha') {
        // Campo intero a onde
        const R = 44 * s;
        const rows = Math.ceil((h + R) / (R * 0.5));
        for (let row = 0; row < rows; row++) {
            const y = row * R * 0.5;
            const off = (row % 2) * R;
            for (let x = -R + off; x < w + R; x += R * 2) {
                for (let k = 3; k >= 1; k--) {
                    ctx.beginPath();
                    ctx.arc(x, y, (R * k) / 3, Math.PI, 0);
                    ctx.strokeStyle = k === 3 ? 'rgba(233, 221, 196, 0.30)' : 'rgba(233, 221, 196, 0.16)';
                    ctx.lineWidth = 2 * s;
                    ctx.stroke();
                }
            }
        }

        // Sole rosso centrale
        const cx = w / 2;
        const cy = h / 2;
        const sunR = Math.min(w, h) * 0.21;
        ctx.fillStyle = 'rgba(163, 50, 44, 0.9)';
        ctx.beginPath();
        ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR * 1.08, 0, Math.PI * 2);
        ctx.stroke();

        // Sakura ai margini
        const sakura = (x, y, r) => {
            for (let i = 0; i < 5; i++) {
                const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
                ctx.beginPath();
                ctx.ellipse(
                    x + Math.cos(a) * r * 0.62,
                    y + Math.sin(a) * r * 0.62,
                    r * 0.46,
                    r * 0.3,
                    a,
                    0,
                    Math.PI * 2
                );
                ctx.fillStyle = 'rgba(228, 184, 192, 0.85)';
                ctx.fill();
            }
            ctx.fillStyle = RED;
            ctx.beginPath();
            ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
            ctx.fill();
        };
        [[90, 130, 20], [w - 110, 170, 17], [130, h - 150, 18], [w - 140, h - 190, 21]]
            .forEach(([x, y, r]) => sakura(x, y, r * s));
    } else {
        // Onde seigaiha (fascia bassa)
        const R = 40 * s;
        const rows = Math.max(4, Math.round(8 * sy));
        for (let row = 0; row < rows; row++) {
            const y = h - 120 * sy + row * R * 0.5;
            const off = (row % 2) * R;
            for (let x = -R + off; x < w + R; x += R * 2) {
                for (let k = 3; k >= 1; k--) {
                    ctx.beginPath();
                    ctx.arc(x, y, (R * k) / 3, Math.PI, 0);
                    ctx.strokeStyle = k === 3 ? 'rgba(233, 221, 196, 0.7)' : 'rgba(233, 221, 196, 0.35)';
                    ctx.lineWidth = 2.5 * s;
                    ctx.stroke();
                }
            }
        }

        // Sole rosso
        const cx = w / 2;
        const sunY = h * 0.38;
        const sunR = 178 * s;
        ctx.fillStyle = 'rgba(163, 50, 44, 0.85)';
        ctx.beginPath();
        ctx.arc(cx, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(233, 221, 196, 0.5)';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.arc(cx, sunY, sunR * 1.07, 0, Math.PI * 2);
        ctx.stroke();

        // Crisantemo (kiku) al centro
        const kikuY = h * 0.42;
        const kikuR = 150 * s;
        for (let ring = 0; ring < 3; ring++) {
            const n = 20 - ring * 3;
            const rr = kikuR * (1 - ring * 0.26);
            for (let i = 0; i < n; i++) {
                const a = (i / n) * Math.PI * 2 + ring * 0.16;
                ctx.save();
                ctx.translate(cx, kikuY);
                ctx.rotate(a);
                ctx.beginPath();
                ctx.ellipse(rr * 0.5, 0, rr * 0.5, rr * 0.135, 0, 0, Math.PI * 2);
                ctx.fillStyle = ring === 0 ? CREAM : ring === 1 ? '#d8caa8' : RED;
                ctx.fill();
                ctx.strokeStyle = 'rgba(20, 16, 14, 0.45)';
                ctx.lineWidth = 1.5 * s;
                ctx.stroke();
                ctx.restore();
            }
        }
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.arc(cx, kikuY, 18 * s, 0, Math.PI * 2);
        ctx.fill();

        // Sakura sparse
        const sakura = (x, y, r) => {
            for (let i = 0; i < 5; i++) {
                const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
                ctx.beginPath();
                ctx.ellipse(
                    x + Math.cos(a) * r * 0.62,
                    y + Math.sin(a) * r * 0.62,
                    r * 0.46,
                    r * 0.3,
                    a,
                    0,
                    Math.PI * 2
                );
                ctx.fillStyle = 'rgba(228, 184, 192, 0.85)';
                ctx.fill();
            }
            ctx.fillStyle = RED;
            ctx.beginPath();
            ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
            ctx.fill();
        };
        [[110, 150, 22], [520, 210, 18], [150, 300, 16], [500, 130, 15], [90, 620, 18], [545, 600, 20], [210, 745, 15], [430, 780, 17]]
            .forEach(([x, y, r]) => sakura(x * sx, y * sy, r * s));

        // Nuvolette stilizzate in alto
        ctx.strokeStyle = 'rgba(201, 163, 92, 0.75)';
        ctx.lineWidth = 3 * s;
        for (const [x, y, k] of [[130, 90, 1], [510, 95, 0.9], [320, 70, 0.8]]) {
            ctx.beginPath();
            ctx.arc(x * sx, y * sy, 22 * k * s, Math.PI * 0.9, Math.PI * 2.1);
            ctx.arc(x * sx + 34 * k * s, y * sy + 4 * s, 16 * k * s, Math.PI * 1.1, Math.PI * 2.2);
            ctx.stroke();
        }
    }

    // Consumo del tessuto
    for (let i = 0; i < 500; i++) {
        ctx.fillStyle = `rgba(10, 8, 12, ${Math.random() * 0.07})`;
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, (1 + Math.random() * 14) * s, 0, Math.PI * 2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}
