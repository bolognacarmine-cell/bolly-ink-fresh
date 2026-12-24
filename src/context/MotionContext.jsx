import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Preferenza di sistema "riduci movimento" (prefers-reduced-motion):
// le animazioni decorative (3D e CSS) si fermano, i gesti manuali restano attivi.
const QUERY = '(prefers-reduced-motion: reduce)';

const MotionContext = createContext({ reduced: false });

export const useMotion = () => useContext(MotionContext);

function readPreference() {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(QUERY).matches;
}

export const MotionProvider = ({ children }) => {
    const [reduced, setReduced] = useState(readPreference);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const mq = window.matchMedia(QUERY);
        const onChange = () => setReduced(mq.matches);
        mq.addEventListener?.('change', onChange);
        return () => mq.removeEventListener?.('change', onChange);
    }, []);

    const value = useMemo(() => ({ reduced }), [reduced]);

    return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
};
