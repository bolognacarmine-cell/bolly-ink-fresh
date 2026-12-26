import React from 'react';
import { useVoice } from '../context/VoiceContext';

const IconSpeaker = ({ muted }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {!muted && <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
        {muted && <path d="M16 9.5l5 5M21 9.5l-5 5" />}
    </svg>
);

// Chip in alto a destra: attiva/disattiva la voce guida di Christian
export const VoiceChip = () => {
    const { enabled, speaking, toggle } = useVoice();
    return (
        <button
            type="button"
            className={`ui-btn bi-chip bi-voice-chip${speaking ? ' is-speaking' : ''}`}
            aria-pressed={enabled}
            aria-label={enabled ? 'Disattiva la voce di Christian' : 'Attiva la voce di Christian'}
            title="Voce guida di Christian"
            onClick={toggle}
        >
            {speaking ? (
                <span className="bi-voice-bars" aria-hidden="true">
                    <i /><i /><i />
                </span>
            ) : (
                <IconSpeaker muted={!enabled} />
            )}
            <span className="bi-voice-label">Voce</span>
        </button>
    );
};

// Sottotitoli e comandi della battuta corrente, stile cartiglio del fumetto
export const VoiceBubble = () => {
    const { line, speaking, needsGesture, replay } = useVoice();
    if (!line) return null;
    // Mostra la bubble solo su desktop (pointer fine); su mobile il chip basta
    const isMobile = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    if (isMobile) return null;
    return (
        <div
            className={`bi-voice-bubble${speaking ? ' is-speaking' : ''}`}
            role="status"
            aria-live="polite"
        >
            <span className="bi-voice-avatar" aria-hidden="true">
                <img src="/brand-emblem.webp" alt="" />
            </span>
            <div className="bi-voice-body">
                <span className="bi-voice-name">
                    Christian
                    {speaking && (
                        <span className="bi-voice-bars bi-voice-bars--inline" aria-hidden="true">
                            <i /><i /><i />
                        </span>
                    )}
                </span>
                {needsGesture && (
                    <button type="button" className="bi-voice-listen" onClick={replay}>
                        <IconSpeaker muted={false} />
                        Ascolta Christian
                    </button>
                )}
            </div>
            {speaking && (
                <button
                    type="button"
                    className="bi-voice-replay"
                    aria-label="Riascolta dall'inizio"
                    title="Riascolta"
                    onClick={replay}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 12a8 8 0 1 0 2.6-5.9" />
                        <path d="M4 4.5V9h4.5" />
                    </svg>
                </button>
            )}
        </div>
    );
};
