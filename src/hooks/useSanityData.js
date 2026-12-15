import { FALLBACK_PROJECTS, AWARDS_DATA, STUDIO_CONTENT, LOCAL_TEXTURES } from '../config/texturePreloadList';

// Hook per dati di fallback (quando Sanity non è disponibile)
export const useSanityData = {
    // Stato dati
    galleryProjects: FALLBACK_PROJECTS,
    awards: AWARDS_DATA,
    studio: STUDIO_CONTENT,
    textures: LOCAL_TEXTURES,
    
    // Flag per sapere se i dati sono caricati
    isLoaded: true, // Già caricato in partenza (fallback)
    
    // Caricamento dati di fallback
    loadFallbackData: async () => {
        // I dati di fallback sono già disponibili istantaneamente
        console.log('Dati di fallback caricati istantaneamente');
    },
    
    // Metodi per accedere ai dati
    getProjectById: (id) => FALLBACK_PROJECTS.find(p => p.id === id),
    getAwardSection: (section) => AWARDS_DATA[section] || AWARDS_DATA.featured,
    getStudioContent: () => STUDIO_CONTENT,
    getTexture: (name) => LOCAL_TEXTURES[name] || LOCAL_TEXTURES.woodPanel,
};

// Export singoli valori per compatibilità
export const {
    galleryProjects,
    awards,
    studio: studioContent,
    isLoaded,
    loadFallbackData,
    getProjectById,
    getAwardSection,
    getStudioContent,
    getTexture,
} = useSanityData;