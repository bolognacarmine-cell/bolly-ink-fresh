import React, { useCallback, useEffect, useRef, useState } from 'react';

// Filodiffusione da salotto: jazz mediterraneo originale generato con la Web
// Audio API. Nessun brano di terzi: pad di accordi maj7/m9, basso morbido e una
// chitarra calda in scala minore, senza percussioni. Se esiste un file con
// licenza in public/audio/musica.mp3, viene riprodotto quello al suo posto.

const BPM = 66;
const EIGHTH = 60 / BPM / 2; // durata di un ottavo in secondi
const STEPS = 32; // 4 battute x 8 ottavi

const mtof = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Giro minore mediterraneo: Am9 · Dm9 · G13 · Cmaj9
const PROGRESSION = [
    { root: 33, notes: [60, 64, 67, 71] },
    { root: 38, notes: [62, 65, 69, 72] },
    { root: 31, notes: [59, 62, 65, 69] },
    { root: 36, notes: [64, 67, 71, 74] },
];

// Melodia rada in scala minore pentatonica (La–Do–Re–Mi–Sol)
const MELODY = { 3: 76, 6: 72, 11: 74, 19: 69, 22: 72, 27: 79 };

const envelope = (param, time, peak, attack, decay) => {
    param.setValueAtTime(0.0001, time);
    param.linearRampToValueAtTime(peak, time + attack);
    param.exponentialRampToValueAtTime(0.0001, time + attack + decay);
};

const playBass = (ctx, out, freq, time, dur) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    envelope(gain.gain, time, 0.3, 0.012, dur);
    osc.connect(gain).connect(out);
    osc.start(time);
    osc.stop(time + dur + 0.1);
};

// Pad d'ambiente: accordo tenuto, attacco e rilascio morbidi
const playPad = (ctx, out, freq, time, dur) => {
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const a = ctx.createOscillator();
    a.type = 'sine';
    a.frequency.value = freq;
    const b = ctx.createOscillator();
    b.type = 'triangle';
    b.frequency.value = freq * 1.002;
    const bGain = ctx.createGain();
    bGain.gain.value = 0.32;
    a.connect(gain);
    b.connect(bGain).connect(gain);
    gain.connect(filter).connect(out);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.05, time + 0.9);
    gain.gain.linearRampToValueAtTime(0.0001, time + dur);
    [a, b].forEach((o) => { o.start(time); o.stop(time + dur + 0.1); });
};

// Chitarra morbida in stile jazz: timbro caldo senza sibilo, vibrato leggero
const playGuitar = (ctx, out, freq, time, dur) => {
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.value = freq;
    const warmth = ctx.createOscillator();
    warmth.type = 'sine';
    warmth.frequency.value = freq;
    const warmthGain = ctx.createGain();
    warmthGain.gain.value = 0.7;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + dur);
    filter.Q.value = 0.5;
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4.6;
    const depth = ctx.createGain();
    depth.gain.value = 1.1;
    lfo.connect(depth).connect(body.frequency);
    body.connect(filter).connect(gain).connect(out);
    warmth.connect(warmthGain).connect(filter);
    envelope(gain.gain, time, 0.08, 0.03, dur);
    [body, warmth].forEach((o) => { o.start(time); o.stop(time + dur + 0.1); });
    lfo.start(time);
    lfo.stop(time + dur + 0.1);
};

const playStep = (ctx, out, time, step) => {
    const bar = Math.floor(step / 8);
    const eighth = step % 8;
    const chord = PROGRESSION[bar];

    // Pad tenuto all'inizio della battuta e basso profondo
    if (eighth === 0) {
        chord.notes.forEach((n, i) => playPad(ctx, out, mtof(n), time + i * 0.06, 4.2));
        playBass(ctx, out, mtof(chord.root), time, 2.4);
    }
    // Alone di quinta a metà battuta, appena accennato
    if (eighth === 4) playBass(ctx, out, mtof(chord.root + 7), time, 1.6);

    // Melodia rada e lunga
    const melody = MELODY[step];
    if (melody) playGuitar(ctx, out, mtof(melody), time, 2.4);
};

const LICENSED_TRACKS = [
    '/audio/barber-adagio.mp3',
    '/audio/musica.mp3',
    '/audio/musica.m4a',
    '/audio/musica.ogg',
    '/audio/musica.wav',
];

const MusicToggle = () => {
    const [playing, setPlaying] = useState(false);
    const [hover, setHover] = useState(false);
    const trackRef = useRef(null);
    const ctxRef = useRef(null);
    const outRef = useRef(null);
    const timerRef = useRef(null);
    const stepRef = useRef(0);
    const nextTimeRef = useRef(0);

    const stop = useCallback(() => {
        if (trackRef.current) {
            const track = trackRef.current;
            track.volume = Math.max(track.volume - 0.1, 0);
            window.setTimeout(() => { track.pause(); }, 400);
            trackRef.current = null;
            setPlaying(false);
            return;
        }
        if (timerRef.current) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
        }
        const ctx = ctxRef.current;
        if (!ctx) return;
        const now = ctx.currentTime;
        const out = outRef.current;
        if (out) {
            out.gain.cancelScheduledValues(now);
            out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), now);
            out.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
        }
        window.setTimeout(() => { ctx.close().catch(() => {}); }, 800);
        ctxRef.current = null;
        outRef.current = null;
        setPlaying(false);
    }, []);

    const start = useCallback(async () => {
        if (ctxRef.current || trackRef.current) return;
        // Brano con licenza fornito dal progetto: ha la precedenza sul synth
        for (const src of LICENSED_TRACKS) {
            try {
                const res = await fetch(src, { method: 'HEAD' });
                const type = res.headers.get('content-type') || '';
                if (res.ok && type.startsWith('audio/')) {
                    const track = new Audio(src);
                    track.loop = true;
                    track.volume = 0.35;
                    await track.play();
                    trackRef.current = track;
                    setPlaying(true);
                    return;
                }
            } catch (e) { /* prova il formato successivo */ }
        }
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();

        const out = ctx.createGain();
        out.gain.value = 0.0001;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -20;
        comp.knee.value = 24;
        comp.ratio.value = 3;
        const delay = ctx.createDelay(1);
        delay.delayTime.value = 0.34;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.26;
        const wet = ctx.createGain();
        wet.gain.value = 0.2;
        out.connect(comp);
        out.connect(delay);
        delay.connect(feedback).connect(delay);
        delay.connect(wet).connect(comp);
        comp.connect(ctx.destination);
        out.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 2.4);

        ctxRef.current = ctx;
        outRef.current = out;
        stepRef.current = 0;
        nextTimeRef.current = ctx.currentTime + 0.15;

        const schedule = () => {
            while (nextTimeRef.current < ctx.currentTime + 0.3) {
                playStep(ctx, out, nextTimeRef.current, stepRef.current);
                stepRef.current = (stepRef.current + 1) % STEPS;
                nextTimeRef.current += EIGHTH;
            }
        };
        schedule();
        timerRef.current = window.setInterval(schedule, 80);
        setPlaying(true);
    }, []);

    useEffect(() => () => {
        if (timerRef.current) window.clearInterval(timerRef.current);
        if (ctxRef.current) ctxRef.current.close().catch(() => {});
        if (trackRef.current) trackRef.current.pause();
    }, []);

    const toggle = () => (playing ? stop() : start());

    return (
        <button
            type="button"
            className="ui-btn"
            aria-pressed={playing}
            aria-label={playing ? 'Disattiva la musica' : 'Attiva la musica'}
            title="Filodiffusione jazz"
            onClick={toggle}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            style={{
                ...musicButtonStyle,
                borderColor: hover ? 'rgba(201,163,92,0.6)' : musicButtonStyle.border,
                background: hover ? 'rgba(201,163,92,0.12)' : musicButtonStyle.background,
                color: hover ? '#f5eee1' : musicButtonStyle.color,
            }}
        >
            <span className={`music-bars${playing ? ' is-on' : ''}`} aria-hidden="true">
                <i /><i /><i />
            </span>
            Musica
        </button>
    );
};

const musicButtonStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '9px',
    padding: '10px 16px',
    borderRadius: '999px',
    border: '1px solid rgba(242, 234, 217, 0.18)',
    background: 'rgba(12, 11, 10, 0.42)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    color: 'rgba(242, 234, 217, 0.82)',
    fontFamily: "'Inter', system-ui, sans-serif",
    fontSize: '0.6rem',
    fontWeight: 500,
    letterSpacing: '0.2em',
    textTransform: 'uppercase',
    cursor: 'pointer',
    pointerEvents: 'auto',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05), 0 10px 30px rgba(0,0,0,0.35)',
};

export default MusicToggle;
