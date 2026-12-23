# Audio del sito

## Voce guida di Christian (`voce/`)

La musica di sottofondo è stata sostituita dalla voce guida di Christian:
una voce maschile italiana (it-IT-DiegoNeural) che accoglie il visitatore e
lo accompagna nelle stanze.

File:

- `voce/benvenuto.mp3` — saluto e benvenuto nel mondo Bolly Ink (parte all'ingresso)
- `voce/studio.mp3` — presentazione dello Studio
- `voce/galleria.mp3` — presentazione della Galleria
- `voce/corridoio.mp3` — ritorno nel Corridoio e invito a scegliere la porta

Per rigenerarli (testi in `scripts/generate_voice.py`):

```bash
uvx --from edge-tts python scripts/generate_voice.py
```

I sottotitoli mostrati nel sito sono definiti in `src/context/VoiceContext.jsx`
e devono corrispondere ai testi delle battute.
