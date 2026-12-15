import { useEffect, useState } from 'react';

// Fallback Projects - i tatuaggi di Christian (public/portfolio/p01..p08.jpg)
export const FALLBACK_PROJECTS = [
    { id: 'p01', title: 'TATTOO 01', artist: 'Christian', front: '/portfolio/p01.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
    { id: 'p02', title: 'TATTOO 02', artist: 'Christian', front: '/portfolio/p02.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
    { id: 'p03', title: 'TATTOO 03', artist: 'Christian', front: '/portfolio/p03.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
    { id: 'p04', title: 'TATTOO 04', artist: 'Christian', front: '/portfolio/p04.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
    { id: 'p05', title: 'TATTOO 05', artist: 'Christian', front: '/portfolio/p05.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
    { id: 'p06', title: 'TATTOO 06', artist: 'Christian', front: '/portfolio/p06.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
    { id: 'p07', title: 'TATTOO 07', artist: 'Christian', front: '/portfolio/p07.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
    { id: 'p08', title: 'TATTOO 08', artist: 'Christian', front: '/portfolio/p08.jpg', url: 'https://www.instagram.com/bolly_ink_/', description: 'Lavoro di Christian.' },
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