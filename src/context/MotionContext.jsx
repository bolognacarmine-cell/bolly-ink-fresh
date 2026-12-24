import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Preferenza "riduci animazioni": usa il sistema (prefers-reduced-motion)
// come default e permette di attivarla/disattivarla dal pulsante in alto a destra.
const STORAGE_KEY = 'bolly-reduce-motion';

const MotionContext = createContext({ reduced: false, toggle: () => {} });

export const useMotion = () => useContext(MotionContext);

function readInitialPreference() {
    if (typeof window === 'undefined') return false;
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === '1') return true;
        if (saved === '0') return false;
    } catch {
        // localStorage non disponibile (es. navigazione privata): usa il sistema
    }
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export const MotionProvider = ({ children }) => {
    const [reduced, setReduced] = useState(readInitialPreference);

    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('bi-reduce-motion', reduced);
        return () => root.classList.remove('bi-reduce-motion');
    }, [reduced]);

    const toggle = useCallback(() => {
        setReduced((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
            } catch {
                // ignora
            }
            return next;
        });
    }, []);

    const value = useMemo(() => ({ reduced, toggle }), [reduced, toggle]);

    return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
};
