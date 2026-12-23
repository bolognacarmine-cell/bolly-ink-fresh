#!/usr/bin/env python3
"""Genera le battute della guida vocale di Christian (voce maschile italiana).

La voce (it-IT-DiegoNeural) viene poi rifinita con ffmpeg per renderla più
umana: pause SSML, equalizzazione calda, compressione leggera, riverbero
impercettibile e normalizzazione loudness. Vengono inoltre aggiunte brevi pause
fra le frasi per un ritmo più naturale e un leggero room-tone in sottofondo.

Richiede edge-tts e ffmpeg:
    uvx --from edge-tts python scripts/generate_voice.py
oppure:
    pip install edge-tts && python scripts/generate_voice.py
"""
import asyncio
import shutil
import subprocess
import tempfile
from pathlib import Path

import edge_tts

VOICE = "it-IT-DiegoNeural"
RATE = "-5%"
PITCH = "-2Hz"


def add_ssml_breaks(text: str) -> str:
    """Inserisce pause SSML dopo punteggatura per un ritmo più naturale."""
    # pausa dopo il punto finale
    text = text + "<break time=\"150ms\"/>"
    # pausa dopo il punto e virgola
    text = text.replace(";", "; <break time=\"100ms\"/>")
    # pausa breve dopo la virgola
    text = text.replace(",", ", <break time=\"80ms\"/>")
    return text


LINES = {
    "benvenuto": (
        "Ciao, sono Christian. Benvenuto nel mio mondo del tatuaggio. "
        "Questo è Bolly Ink. Qui ogni storia prende forma sulla pelle, con calma, "
        "ascolto e precisione. Vieni, ti accompagno alla scoperta dello studio e della galleria."
    ),
    "studio": (
        "Questo è il mio studio privato. È qui che lavoro ogni giorno, dove scegliiamo "
        "insieme il disegno, i dettagli e il modo migliore per raccontare la tua storia. "
        "Clicca su un quadro, e lo guardiamo da vicino."
    ),
    "galleria": (
        "Eccoci nella galleria. Qui puoi scoprire i miei tatuaggi e i video dei lavori "
        "che ho realizzato. Clicca su un quadro per vedere i dettagli, oppure scegli un "
        "video e lo proiettiamo sullo schermo."
    ),
    "corridoio": (
        "Ed eccoci di nuovo nel corridoio. Scegli tu da dove iniziare: lo studio a sinistra, "
        "la galleria a destra. Oppure usa i pulsanti qui sotto. Buona visita!"
    ),
    "contatto": (
        "Ah, ti ricordo che per contattarmi puoi usare il cellulare e il pc sulle scrivanie."
    ),
}


async def main() -> None:
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg non trovato: installalo per rifinire la voce.")
    out_dir = Path(__file__).resolve().parent.parent / "public" / "audio" / "voce"
    out_dir.mkdir(parents=True, exist_ok=True)
    # cache per il room-tone rosa (rumore lento, privo di armoniche invasive)
    room_tone_path = Path(tempfile.mkdtemp()) / "room-tone.mp3"
    # genera rumore rosa una volta
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "lavfi",
            "-i", "anoisesrc=type=prink:duration=60",
            "-af", f"volume={'-60dB'}",
            "-ar", "44100", "-ac", "1",
            "-codec:a", "mp3", "-b:a", "64k",
            str(room_tone_path),
        ],
        check=True,
    )

    with tempfile.TemporaryDirectory() as tmp:
        for name, text in LINES.items():
            enriched = add_ssml_breaks(text)
            raw = Path(tmp) / f"{name}-raw.mp3"
            out = out_dir / f"{name}.mp3"
            communicate = edge_tts.Communicate(enriched, VOICE, rate=RATE, pitch=PITCH)
            await communicate.save(str(raw))

            # chain: highpass -> EQ -> compand -> loudnorm -> mix room-tone at -60dB
            chain = (
                "highpass=f=80,"
                "equalizer=f=150:t=q:w=1.5:g=1.5,"
                "equalizer=f=800:t=q:w=1.2:g=0.8,"
                "equalizer=f=3500:t=q:w=1.1:g=1.2,"
                "equalizer=f=8000:t=q:w=1.0:g=-1.0,"
                "compand=attacks=0:points=-120|0|-20|-8:-6|-2|0,"
                "loudnorm=I=-16:TP=-1.5:LRA=7"
            )
            subprocess.run(
                [
                    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                    "-i", str(raw),
                    "-af", chain,
                    "-i", str(room_tone_path),
                    "-af", "amix=inputs=2:duration=longest:dropout_transition=5",
                    "-ar", "44100", "-ac", "1",
                    "-codec:a", "libmp3lame", "-b:a", "128k",
                    str(out),
                ],
                check=True,
            )
            size_kb = out.stat().st_size // 1024
            print(f"scritto {out.name} ({size_kb} KB)")


if __name__ == "__main__":
    asyncio.run(main())
