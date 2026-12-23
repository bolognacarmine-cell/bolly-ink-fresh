import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { useProgress } from '@react-three/drei';
import { useScene } from './SceneContext';

// Battute della guida vocale di Christian (voce maschile italiana, edge-tts).
// I testi corrispondono ai file in public/audio/voce generati da scripts/generate_voice.py.
export const VOICE_LINES = {
    benvenuto: {
        src: '/audio/voce/benvenuto.mp3',
        text: 'Ciao, sono Christian. Benvenuto nel mio mondo del tatuaggio. Qui ogni storia prende forma sulla pelle, con calma, ascolto e precisione. Vieni, ti accompagno alla scoperta dello studio e della galleria.',
    },
    studio: {
        src: '/audio/voce/studio.mp3',
        text: 'Questo è il mio studio privato. È qui che lavoro ogni giorno, dove scegliamo insieme il disegno, i dettagli e il modo migliore per raccontare la tua storia. Clicca su un quadro, e lo guardiamo da vicino.',
    },
    galleria: {
        src: '/audio/voce/galleria.mp3',
        text: 'Eccoci nella galleria. Qui puoi scoprire i miei tatuaggi e i video dei lavori che ho realizzato. Clicca su un quadro per vedere i dettagli, oppure scegli un video e lo proietto sullo schermo.',
    },
    corridoio: {
        src: '/audio/voce/corridoio.mp3',
        text: 'Ed eccoci di nuovo nel corridoio. Scegli tu da dove iniziare: lo studio a sinistra, la galleria a destra. Oppure usa i pulsanti qui sotto. Buona visita!',
    },
    contatto: {
        src: '/audio/voce/contatto.mp3',
        text: 'Ah, ti ricordo che per contattarmi puoi usare il cellulare e il pc sulle scrivanie.',
    },
    bonus: {
        src: '/audio/voce/bonus.mp3',
        text: 'Oh quasi dimenticavo, ricordati di prenotare utilizzando il cellulare e il pc sulle scrivanie.',
    },
};

// Stanze della scena -> battuta corrispondente
const ROOM_LINES = {
    corridor: 'corridoio',
    studio: 'studio',
    gallery: 'galleria',
};
const lineKeyForRoom = (room) => ROOM_LINES[room] || 'corridoio';

const VoiceContext = createContext(null);
export const useVoice = () => useContext(VoiceContext);

export const VoiceProvider = ({ children }) => {
    const { currentRoom } = useScene();
    const { active, progress } = useProgress();

    const [enabled, setEnabled] = useState(true);
    const [speaking, setSpeaking] = useState(false);
    const [line, setLine] = useState(null);
    const [needsGesture, setNeedsGesture] = useState(false);
    const [ready, setReady] = useState(false);

    const audioRef = useRef(null);
    const ctxRef = useRef(null);
    const analyserRef = useRef(null);
    const dataRef = useRef(null);
    const enabledRef = useRef(true);
    const speakingRef = useRef(false);
    const levelRef = useRef(0);
    const roomRef = useRef(currentRoom);
    const prevRoomRef = useRef(currentRoom);
const bonusDoneRef = useRef(false);
    const lineKeyRef = useRef(null);
    const needsGestureRef = useRef(false);
    const hideTimerRef = useRef(null);
    const rafRef = useRef(0);
    const welcomeDoneRef = useRef(false);
    const playLineRef = useRef(null);
    const unlockRef = useRef(null);

    useEffect(() => { enabledRef.current = enabled; }, [enabled]);
    useEffect(() => { roomRef.current = currentRoom; }, [currentRoom]);

    // La scena è pronta quando il caricamento finisce (con fallback di sicurezza)
    useEffect(() => {
        if (!active && progress >= 99) setReady(true);
    }, [active, progress]);

    useEffect(() => {
        if (ready) return undefined;
        const fallback = window.setTimeout(() => setReady(true), 7000);
        return () => window.clearTimeout(fallback);
    }, [ready]);

    const ensureAudio = useCallback(() => {
        if (!audioRef.current) {
            const audio = new Audio();
            audio.preload = 'auto';
            audioRef.current = audio;
        }
        return audioRef.current;
    }, []);

    // Sblocca il contesto audio (e l'analizzatore per il movimento della bocca)
    // al primo gesto dell'utente. Prima del gesto l'audio usa il normale
    // elemento <audio>, così il saluto automatico non viene mai silenziato.
    const unlock = useCallback(() => {
        const audio = ensureAudio();
        if (!ctxRef.current) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) {
                try {
                    const ctx = new Ctx();
                    const source = ctx.createMediaElementSource(audio);
                    const analyser = ctx.createAnalyser();
                    analyser.fftSize = 512;
                    analyser.smoothingTimeConstant = 0.45;
                    source.connect(analyser);
                    analyser.connect(ctx.destination);
                    ctxRef.current = ctx;
                    analyserRef.current = analyser;
                    dataRef.current = new Uint8Array(analyser.fftSize);
                } catch {
                    /* ambiente senza Web Audio: resta l'animazione sintetica */
                }
            }
        }
        if (ctxRef.current && ctxRef.current.state === 'suspended') {
            ctxRef.current.resume().catch(() => {});
        }
    }, [ensureAudio]);
    unlockRef.current = unlock;

    // Livello della voce (0..1) per animare la bocca di Christian e le barre UI.
    const tick = useCallback(() => {
        if (!speakingRef.current) {
            levelRef.current = 0;
            return;
        }
        let target = 0;
        const analyser = analyserRef.current;
        const data = dataRef.current;
        const ctx = ctxRef.current;
        const audio = audioRef.current;

        if (analyser && data && ctx && ctx.state === 'running') {
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i += 1) {
                const v = (data[i] - 128) / 128;
                sum += v * v;
            }
            target = Math.min(1, Math.sqrt(sum / data.length) * 6.5);
        }

        // Fallback (contesto audio non ancora attivo): inviluppo di sillabe
        // irregolari con micro-pause, sincronizzato con il tempo dell'audio.
        if (target < 0.02 && audio && !audio.paused) {
            const t = audio.currentTime;
            const syll = Math.abs(Math.sin(t * 11.3) * 0.6 + Math.sin(t * 17.7 + 1.3) * 0.4);
            const pause = Math.sin(t * 2.1 + 0.4) > -0.55 ? 1 : 0.08;
            target = 0.1 + syll * 0.62 * pause;
        }

        const prev = levelRef.current;
        const ease = target > prev ? 0.55 : 0.25;
        levelRef.current = prev + (target - prev) * ease;
        rafRef.current = requestAnimationFrame(tick);
    }, []);

    const stopAll = useCallback(() => {
        const audio = audioRef.current;
        if (audio) {
            audio.onended = null;
            audio.onerror = null;
            audio.pause();
        }
        cancelAnimationFrame(rafRef.current);
        if (hideTimerRef.current) {
            window.clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
        }
        speakingRef.current = false;
        levelRef.current = 0;
        lineKeyRef.current = null;
        setSpeaking(false);
        setLine(null);
        setNeedsGesture(false);
        needsGestureRef.current = false;
    }, []);

    const playLine = useCallback((key) => {
        const entry = VOICE_LINES[key];
        if (!entry || !enabledRef.current) return;
        const audio = ensureAudio();

        // Interrompe l'eventuale battuta precedente
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
        try { audio.currentTime = 0; } catch { /* ignora */ }
        cancelAnimationFrame(rafRef.current);
        if (hideTimerRef.current) {
            window.clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
        }

        lineKeyRef.current = key;
        setLine({ key, text: entry.text });
        setNeedsGesture(false);
        needsGestureRef.current = false;
        audio.src = entry.src;
        audio.volume = 1;

        const finish = () => {
            if (lineKeyRef.current !== key) return;
            cancelAnimationFrame(rafRef.current);
            speakingRef.current = false;
            levelRef.current = 0;
            setSpeaking(false);
            hideTimerRef.current = window.setTimeout(() => {
                if (!speakingRef.current) setLine(null);
            }, 2400);
        };
        audio.onended = finish;
        audio.onerror = finish;

        if (ctxRef.current && ctxRef.current.state === 'suspended') {
            ctxRef.current.resume().catch(() => {});
        }

        const startAnimation = () => {
            if (lineKeyRef.current !== key) return;
            speakingRef.current = true;
            setSpeaking(true);
            cancelAnimationFrame(rafRef.current);
            rafRef.current = requestAnimationFrame(tick);
        };

        let playPromise;
        try {
            playPromise = audio.play();
        } catch {
            playPromise = null;
        }

        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(startAnimation).catch(() => {
                if (lineKeyRef.current !== key) return;
                // Autoplay bloccato dal browser: il testo resta visibile
                // e parte al primo gesto del visitatore.
                needsGestureRef.current = true;
                setNeedsGesture(true);
                speakingRef.current = false;
                setSpeaking(false);
            });
        } else {
            startAnimation();
        }
    }, [ensureAudio, tick]);
    playLineRef.current = playLine;

    // Primo gesto: sblocca l'audio e, se il saluto era bloccato, lo avvia.
    useEffect(() => {
        const onGesture = (e) => {
            unlockRef.current?.();
            if (!needsGestureRef.current) return;
            const target = e.target;
            if (target && typeof target.closest === 'function' && target.closest('.bi-voice-bubble')) {
                return; // gestito dal pulsante "Ascolta"
            }
            needsGestureRef.current = false;
            setNeedsGesture(false);
            playLineRef.current?.(lineKeyRef.current || 'benvenuto');
        };
        window.addEventListener('pointerdown', onGesture, true);
        window.addEventListener('keydown', onGesture, true);
        return () => {
            window.removeEventListener('pointerdown', onGesture, true);
            window.removeEventListener('keydown', onGesture, true);
        };
    }, []);

    // Saluto e benvenuto all'ingresso nel sito
    useEffect(() => {
        if (!ready) return undefined;
        const timer = window.setTimeout(() => {
            if (welcomeDoneRef.current) return;
            welcomeDoneRef.current = true;
            if (lineKeyRef.current) return;
            const room = roomRef.current;
            

    // Dopo la visita, Christian ricorda di prenotare
    if (currentRoom === 'corridor' && !bonusDoneRef.current) {
        playLineRef.current?.('bonus');
        bonusDoneRef.current = true;
    }
playLineRef.current?.(room === 'corridor' ? 'benvenuto' : lineKeyForRoom(room));
        }, 550);
        return () => window.clearTimeout(timer);
    }, [ready]);

    // Cambio stanza: Christian accompagna il visitatore con una battuta dedicata
    useEffect(() => {
        const prev = prevRoomRef.current;
        if (currentRoom === prev) return undefined;
        prevRoomRef.current = currentRoom;
        if (!enabledRef.current) return undefined;
        const timer = window.setTimeout(() => {
            const room = roomRef.current;
            if (room === 'corridor') {
                // Prima volta che si torna in corridoio: ricorda il contatto
                if (!welcomeDoneRef.current) {
                    playLineRef.current?.('contatto');
                    welcomeDoneRef.current = true;
                }
            }
            playLineRef.current?.(lineKeyForRoom(currentRoom));
        }, 280);
        return () => window.clearTimeout(timer);
    }, [currentRoom]);

    const toggle = useCallback(() => {
        const next = !enabledRef.current;
        enabledRef.current = next;
        setEnabled(next);
        if (!next) {
            stopAll();
            return;
        }
        const room = roomRef.current;
        playLine(room === 'corridor' && !welcomeDoneRef.current ? 'benvenuto' : lineKeyForRoom(room));
    }, [playLine, stopAll]);

    const replay = useCallback(() => {
        const fallback = roomRef.current === 'corridor' && !welcomeDoneRef.current ? 'benvenuto' : lineKeyForRoom(roomRef.current);
        playLine(lineKeyRef.current || fallback);
    }, [playLine]);

    useEffect(() => () => {
        const audio = audioRef.current;
        if (audio) {
            audio.onended = null;
            audio.onerror = null;
            audio.pause();
        }
        cancelAnimationFrame(rafRef.current);
        if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
        if (ctxRef.current) ctxRef.current.close().catch(() => {});
    }, []);

    const value = useMemo(() => ({
        enabled,
        speaking,
        line,
        needsGesture,
        levelRef,
        speakingRef,
        toggle,
        replay,
    }), [enabled, speaking, line, needsGesture, toggle, replay]);

    return (
        <VoiceContext.Provider value={value}>
            {children}
        </VoiceContext.Provider>
    );
};
