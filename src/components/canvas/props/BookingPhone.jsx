import React, { useMemo, useState, useEffect } from 'react';
import { RoundedBox, Html } from '@react-three/drei';
import * as THREE from 'three';

const WHATSAPP_URL = 'https://wa.me/393803792891';

/**
 * Chip di indicazione per gli elementi cliccabili (telefono, PC).
 */
const BookingHint = () => {
    // Su mobile la chip è ridotta e semitrasparente: meno invadente nella scena
    const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 640);
    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth <= 640);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return (
    <>
        <style>{`
            @keyframes bolly-hint-blink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.35; }
            }
        `}</style>
        <div style={{ ...labelStyle, ...(isMobile ? { padding: '3px 6px', gap: '3px', opacity: 0.82 } : null), animation: 'bolly-hint-blink 1.6s ease-in-out infinite' }}>
            <span style={{ ...iconWrapStyle, ...(isMobile ? { width: '12px', height: '12px' } : null) }}>
                <svg width={isMobile ? 11 : 15} height={isMobile ? 11 : 15} viewBox="0 0 24 24" fill="none" stroke="#0e2a18" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2Z" />
                </svg>
            </span>
            <span style={textColStyle}>
                <span style={{ ...eyebrowStyle, ...(isMobile ? { fontSize: '5px' } : null) }}>Prenotazioni</span>
                <span style={{ ...mainStyle, ...(isMobile ? { fontSize: '7.5px' } : null) }}>Prenota su WhatsApp</span>
            </span>
        </div>
    </>
    );
};

/**
 * Schermo dello smartphone: chat WhatsApp in stile Bolly Ink.
 */
const makeScreenTexture = () => {
    const W = 256;
    const H = 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Sfondo chat
    ctx.fillStyle = '#ece5dd';
    ctx.fillRect(0, 0, W, H);

    // Header WhatsApp
    ctx.fillStyle = '#075e54';
    ctx.fillRect(0, 0, W, 58);
    ctx.fillStyle = '#25d366';
    ctx.beginPath();
    ctx.arc(24, 29, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Inter", sans-serif';
    ctx.fillText('Bolly Ink', 48, 27);
    ctx.font = '11px "Inter", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('online', 48, 42);

    // Fumetti
    const bubble = (x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.fill();
    };
    ctx.fillStyle = '#1b191d';
    ctx.font = '13px "Inter", sans-serif';
    bubble(14, 76, 150, 38, '#ffffff');
    ctx.fillText('Ciao! Vuoi prenotare?', 24, 100);
    bubble(92, 126, 150, 38, '#dcf8c6');
    ctx.fillText('Sì, un tattoo!', 104, 150);
    bubble(14, 176, 170, 38, '#ffffff');
    ctx.fillText('Quando ti va bene?', 24, 200);

    // Grande CTA in basso
    ctx.fillStyle = '#25d366';
    ctx.beginPath();
    ctx.roundRect(24, 300, 208, 54, 27);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRENOTA ORA', 128, 334);

    // Barra di input
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(10, H - 44, W - 58, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#25d366';
    ctx.beginPath();
    ctx.arc(W - 30, H - 28, 16, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

/**
 * Smartphone su supporto in ottone, cliccabile: apre la chat WhatsApp per prenotare.
 * y = 0 corrisponde al piano d'appoggio.
 */
const BookingPhone = ({ position = [0, 0, 0], rotation = [0, 0, 0] }) => {
    const screenTex = useMemo(makeScreenTexture, []);

    return (
        <group
            position={position}
            rotation={rotation}
            scale={1.4}
            onClick={(e) => {
                e.stopPropagation();
                window.open(WHATSAPP_URL, '_blank', 'noopener');
            }}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        >
            {/* Base in ottone */}
            <mesh position={[0, 0.006, 0.01]}>
                <cylinderGeometry args={[0.055, 0.062, 0.012, 24]} />
                <meshStandardMaterial color="#c9ab63" metalness={0.85} roughness={0.3} />
            </mesh>
            {/* Braccio di appoggio */}
            <mesh position={[0, 0.055, -0.038]} rotation={[-0.32, 0, 0]}>
                <boxGeometry args={[0.032, 0.1, 0.008]} />
                <meshStandardMaterial color="#c9ab63" metalness={0.85} roughness={0.3} />
            </mesh>

            {/* Smartphone inclinato */}
            <group position={[0, 0.1, 0.008]} rotation={[-0.2, 0, 0]}>
                <RoundedBox args={[0.098, 0.196, 0.01]} radius={0.012} smoothness={4}>
                    <meshStandardMaterial color="#111114" roughness={0.35} metalness={0.3} />
                </RoundedBox>
                <mesh position={[0, 0, 0.006]}>
                    <planeGeometry args={[0.088, 0.182]} />
                    <meshBasicMaterial map={screenTex} toneMapped={false} />
                </mesh>
            </group>

            {/* Etichetta "prenota" */}
            <Html position={[0, 0.46, 0]} center distanceFactor={9} occlude={false}>
                <BookingHint />
            </Html>
        </group>
    );
};

const labelStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '5px 7px',
    borderRadius: '10px',
    background: 'linear-gradient(180deg, rgba(26, 24, 21, 0.94), rgba(13, 12, 11, 0.94))',
    border: '1px solid rgba(242, 234, 217, 0.22)',
    color: '#f2ead9',
    fontFamily: "'Inter', system-ui, sans-serif",
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)',
    backdropFilter: 'blur(6px)',
};

const iconWrapStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    background: '#25d366',
    boxShadow: '0 0 12px rgba(37, 211, 102, 0.55)',
    flexShrink: 0,
};

const textColStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    lineHeight: 1.1,
};

const eyebrowStyle = {
    fontSize: '6.5px',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'rgba(242, 234, 217, 0.55)',
};

const mainStyle = {
    fontSize: '9px',
    fontWeight: 600,
    letterSpacing: '0.01em',
};

export { BookingPhone, BookingHint };
