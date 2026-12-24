import { useEffect, useState } from 'react';

// Fallback Projects - i tatuaggi di Christian (public/portfolio/ig01..ig08.jpg)
// Foto reali dal profilo Instagram @bolly_ink_, ritagliate 1200px in formato
// stampa galleria (AR 1.84). Le vecchie p01..p08 restano in public/portfolio
// come backup: per tornare indietro basta ripristinare questo elenco.
export const FALLBACK_PROJECTS = [
    { id: 'ig01', title: 'TIGRE DI FUOCO', artist: 'Christian', front: '/portfolio/ig01-tigre.webp', video: '/portfolio/videos/ig01-tigre.mp4', poster: '/portfolio/videos/posters/ig01-tigre.webp', url: 'https://www.instagram.com/reel/DfXKW0dIZcl/', description: 'Tatuaggio di una tigre avvolta dalle fiamme su una gamba.' },
    { id: 'ig02', title: 'FOSSA DEI LEONI', artist: 'Christian', front: '/portfolio/ig02-leoni.webp', video: '/portfolio/videos/ig02-leoni.mp4', poster: '/portfolio/videos/posters/ig02-leoni.webp', url: 'https://www.instagram.com/reel/DeeajdnI7RY/', description: 'Tatuaggio blackwork sulla schiena: branco di leoni e figura umana.' },
    { id: 'ig03', title: 'MASCHERA ONI', artist: 'Christian', front: '/portfolio/ig03-oni.webp', video: null, url: 'https://www.instagram.com/p/DembkIwCAIs/', description: 'Tatuaggio di una maschera oni in blackwork su una gamba.' },
    { id: 'ig04', title: 'GEISHA', artist: 'Christian', front: '/portfolio/ig04-geisha.webp', video: null, url: 'https://www.instagram.com/p/DgIrETniCDe/', description: 'Flash disponibile: ritratto in bianco e nero di una geisha.' },
    { id: 'ig05', title: 'TESCHIO', artist: 'Christian', front: '/portfolio/ig05-teschio.webp', video: null, url: 'https://www.instagram.com/p/DgIrETniCDe/', description: 'Flash disponibile: teschio con mani sul volto e mano in uno specchio.' },
    { id: 'ig06', title: 'VOLTO BENDATO', artist: 'Christian', front: '/portfolio/ig06-volto-bendato.webp', video: '/portfolio/videos/ig06-volto-bendato.mp4', poster: '/portfolio/videos/posters/ig06-volto-bendato.webp', url: 'https://www.instagram.com/reel/DfAFySWISTO/', description: 'Tatuaggio realistico sul braccio: volto di donna con benda sugli occhi.' },
    { id: 'ig07', title: 'FIGURE CLASSICHE', artist: 'Christian', front: '/portfolio/ig07-figure.webp', video: null, url: 'https://www.instagram.com/p/DembkIwCAIs/', description: 'Tatuaggio in blackwork su una gamba: scena con figure classiche.' },
    { id: 'ig08', title: 'KOI E ONDE', artist: 'Christian', front: '/portfolio/ig08-koi.webp', video: '/portfolio/videos/ig08-koi.mp4', poster: '/portfolio/videos/posters/ig08-koi.webp', url: 'https://www.instagram.com/p/DYPQSuECGf7/', description: 'Lavori in corso su una gamba: koi e onde in stile giapponese, tratto. Il video mostra l\'esecuzione.' },
];

// Video da TikTok @__bolly_ink_ (recuperati via tikwm): poster 16:9 con
// sfondo sfocato dai frame dei video; `poster` = frame originale del video.
export const TIKTOK_PROJECTS = [
    { id: 'tt01', title: 'SESSIONE REALISM', artist: 'Christian', front: '/portfolio/tiktok-session-realism.webp', video: '/portfolio/videos/tiktok-session-realism.mp4', poster: '/portfolio/videos/posters/tiktok-session-realism.webp', url: 'https://www.tiktok.com/@__bolly_ink/video/7700573352171195681', description: 'Sessione di tatuaggio black & grey realistico: Christian al lavoro sul braccio del cliente. Video da TikTok @__bolly_ink.' },
    { id: 'tt02', title: 'CYBERSIGILISM', artist: 'Christian', front: '/portfolio/tiktok-cybersigilism.webp', video: '/portfolio/videos/tiktok-cybersigilism.mp4', poster: '/portfolio/videos/posters/tiktok-cybersigilism.webp', url: 'https://www.tiktok.com/@__bolly_ink/video/7689463800138861857', description: 'Cybersigilism: linee organiche e aggressive che seguono la forma del braccio. Video da TikTok @__bolly_ink.' },
    { id: 'tt03', title: 'SEDUTA GIAPPONESE', artist: 'Christian', front: '/portfolio/tiktok-seduta-giapponese.webp', video: '/portfolio/videos/tiktok-seduta-giapponese.mp4', poster: '/portfolio/videos/posters/tiktok-seduta-giapponese.webp', url: 'https://www.tiktok.com/@__bolly_ink/video/7638976139637099808', description: 'Prima seduta di un giapponese: lo stencil delle onde sulla gamba prende forma durante il lavoro. Video da TikTok @__bolly_ink.' },
    { id: 'tt04', title: 'DIMMI COSA VEDI', artist: 'Christian', front: '/portfolio/tiktok-dimmi-cosa-vedi.webp', video: '/portfolio/videos/tiktok-dimmi-cosa-vedi.mp4', poster: '/portfolio/videos/posters/tiktok-dimmi-cosa-vedi.webp', url: 'https://www.tiktok.com/@__bolly_ink/video/7594606313364049174', description: '«Dimmi cosa ci vedi e ti dirò chi sei»: primo piano del lavoro in corso. Video da TikTok @__bolly_ink.' },
    { id: 'tt05', title: 'IL LAMENTO', artist: 'Christian', front: '/portfolio/tiktok-il-lamento.webp', video: '/portfolio/videos/tiktok-il-lamento.mp4', poster: '/portfolio/videos/posters/tiktok-il-lamento.webp', url: 'https://www.tiktok.com/@__bolly_ink/video/7579994672416771350', description: 'Quando mi lamento di questo lavoro, poi ricordo come guariscono certi tatuaggi. Video da TikTok @__bolly_ink.' },
];

// Awards Data - 4 categorie di riconoscimenti
export const AWARDS_DATA = {
    featured: {
        id: 'award-featured',
        layout: 'certificate_grid',
        title: 'Featured Projects Collection',
        items: [
            { label: 'Featured - Awwwards', date: 'May 2025', image: '/textures/about/FEATURED.webp', url: 'https://awwwards.com' },
            { label: 'Tattoo Convention Guest Artist', date: 'June 2025', image: '/textures/about/FEATURED.webp', url: 'https://cssdesignawards.com' },
            { label: 'Featured - The FWA', date: 'July 2025', image: '/textures/about/FEATURED.webp', url: 'https://thefwa.com' },
            { label: 'Featured - Behance', date: 'August 2025', image: '/textures/about/FEATURED.webp', url: 'https://behance.net' },
        ],
        platformConfig: {
            label: 'HONOR',
            color: '#1a1a1a',
            icon: '⭐'
        }
    },
    sotd: {
        id: 'award-sotd',
        layout: 'certificate_grid',
        title: 'Site of the Day Awards',
        items: [
            { label: 'SOTD - GSAP', date: 'February 13, 2026', image: '/textures/about/SOTDAYYOUNGMULTIGSAP.webp', url: 'https://www.linkedin.com/posts/greensock_site-of-the-day-young-multi-this-immersive-activity-7427567524940017664-zU2n?utm_source=share&utm_medium' },
            { label: 'SOTD - FWA', date: 'March 1, 2026', image: '/textures/about/SOTD.webp', url: 'https://fwa.com' },
            { label: 'SOTD - CSS Design Awards', date: 'April 15, 2026', image: '/textures/about/SOTD.webp', url: 'https://cssdesignawards.com' },
        ],
        platformConfig: {
            label: 'SOTD',
            color: '#ffd700',
            icon: '🏆'
        }
    },
    convention: {
        id: 'award-convention',
        layout: 'certificate_grid',
        title: 'Convention Participation',
        items: [
            { label: 'Tattoo Expo NYC', date: 'May 2025', image: '/textures/about/FEATURED.webp', url: 'https://tattooconvention.nyc' },
            { label: 'International Tattoo Convention', date: 'June 2025', image: '/textures/about/FEATURED.webp', url: 'https://international-tattoo-conv.com' },
        ],
        platformConfig: {
            label: 'CONVENTION',
            color: '#8b4513',
            icon: '🎪'
        }
    }
};

// Studio Content Data - Informazioni studio (locali)
export const STUDIO_CONTENT = {
    artistName: 'Christian',
    artistTitle: 'Lead Artist & Owner',
    studioName: 'Bolly Ink Tattoo Studio',
    studioDescription: 'Specializing in blackwork, realism, and traditional tattoo art since 2015. Every tattoo tells a personal story.',
    studioPhilosophy: 'Hygiene, precision, custom design - we create art you\'ll wear for a lifetime.',
    contactEmail: 'info@bollyink.com',
    phone: '+1 (555) 123-4567',
    instagram: 'https://www.instagram.com/bolly_ink_/',
    address: '123 Art Street, Creative City'
};

// Textures Path Mapping - mapping locale per le texture
export const LOCAL_TEXTURES = {
    // Studio textures
    studioMonitor: '/textures/studio/monitor_front.webp',
    studioMonitorPainted: '/textures/studio/monitor_front_painted.webp',
    studioFloor: '/textures/studio/floor.webp',
    studioWall: '/textures/studio/wall.webp',
    
    // Gallery textures
    galleryWall: '/textures/gallery/wall.webp',
    ceilingBeam: '/textures/gallery/ceiling_beam.webp',
    
    // About textures
    aboutWall: '/textures/about/wall.webp',
    aboutFloor: '/textures/about/floor.webp',
    
    // Corridor textures
    corridorWall: '/textures/corridor/wall.webp',
    corridorFloor: '/textures/corridor/floor.webp',
    
    // General
    woodPanel: '/textures/wood/panel.webp',
    brickWall: '/textures/brick/wall.webp',
};