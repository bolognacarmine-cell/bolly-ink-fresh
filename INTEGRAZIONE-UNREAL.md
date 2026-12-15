# Integrazione Unreal Engine 5 — Bolly Ink Tattoo Studio

Il sito Three.js (`bolly-ink-fresh`) può esportare la scena corrente in **GLB binario**,
importabile direttamente in Unreal Engine 5 come asset statico. Le interazioni
(click, drag sulle funi, link WhatsApp) vanno rimontate in Blueprint: sono elencate
in fondo con la mappa nome → comportamento attuale nel sito web.

## 1. Esportare una stanza in GLB

1. Avvia il sito: `npm run dev`
2. Apri nel browser: `http://localhost:5173/?export`
3. Naviga nella stanza da esportare (Corridoio, Studio o Galleria) con i bottoni
   o cliccando le porte — l'export usa la scena **in quel momento**.
4. Premi **`E`** (oppure, da console: `window.__exportGLB()`).
5. Il browser scarica **`bolly-ink.glb`** (un file per stanza: ripeti il passo
   per Corridoio, Studio e Galleria).

Da console dovresti vedere `window.__bollyExportDone === true` a export completato.

## 2. Cosa contiene il GLB

- Geometrie procedurali della stanza (arredi, funi, lettino, lampade, porte…)
- Materiali `Standard`/`Basic` con texture incorporate nel file:
  parquet quercia chiara, parete di mattoni, tappeti giapponesi, schermi PC/telefono,
  targhe delle porte, tessuto della cesta, immagini portfolio
- Le immagini ritagliate con trasparenza: Christian nel corridoio (corpo e
  avambraccio sono mesh separate), l'illustrazione di Christian che tatua nello Studio
- Luci puntuali/faretti (standard `KHR_lights_punctual` di glTF)
- Sfere di hit invisibili per i click: **escluse** dall'export

Scala: 1 unità Three.js = 1 metro. glTF → UE converte automaticamente in cm.

## 3. Cosa NON viene esportato (da ricreare in UE)

Sono elementi DOM/HTML del sito web, non oggetti 3D:

| Elemento | Nel sito | In UE (idea) |
|---|---|---|
| Insegna neon "BOLLY INK / TATTOO STUDIO" (corridoio) | Html + sfarfallio | TextRender/materiale emissivo su plane, o texture canvas |
| Neon "TATTOO" (galleria) | Html | come sopra |
| Etichette "Prenota su WhatsApp" (telefono/PC) | Html lampeggiante | Widget su plane o texture lampeggiante |
| Didascalie lavori (galleria) | Html | TextRender3D o decal |
| Overlay UI (header, bottoni, indicatore stanza) | DOM | UMG Widget Blueprint |

## 4. Import in UE5 (passi essenziali)

1. Crea un progetto UE5 (Blueprint, template vuoto o ArchViz).
2. Trascina `bolly-ink.glb` nel **Content Browser** (o File → Import).
   Nella finestra di import lascia: *Import Meshes*, *Create Materials*,
   *Import Textures*; deseleziona *Combine Meshes* per mantenere le parti separate
   (utile per avambraccio, porte, lampade).
3. Posiziona gli attori della stanza in livello. Genera collisioni
   (*Generate Collision ▸ Convex Hull* o Box) dove servono click/trigger.
4. **Materiali**: UE crea materiali con le texture importate. Per i ritagli
   trasparenti (Christian, illustrazione Studio) imposta
   *Blend Mode = Masked* (o Translucent) sul materiale della maschera alfa.
5. **Luci**: le intensità glTF vanno adattate alle unità fisiche UE
   (candela/lumen): regola `Intensity` e `Attenuation Radius` di Point/SpotLight
   a occhio sulla scena importata. Aggiungi una SkyLight/ambientale equivalente
   all'`ambientLight` del sito.
6. **Post-processing**: `toneMapped={false}` nel web ≈ colori non tonemappati;
   in UE usa un *PostProcessVolume* con esposizione/tonemapper a gusto
   (consigliato: ACES con esposizione manuale, stile cinematografico scuro).

## 5. Interazioni da rimontare in Blueprint

| Nel sito web | Comportamento attuale | In UE (Blueprint) |
|---|---|---|
| Porte Studio/Galleria | click → entra nella stanza (camera orbit dedicata) | Click su mesh porta → *Open Level* / Streaming Levels o teleport della camera |
| Lampade a sospensione corridoio (3) | click → accendi/spegni singolarmente | Click → Toggle PointLight + parametro emissivo del bulbo |
| Lampadine Edison galleria (3) | click → accendi/spegni | come sopra |
| Faretti galleria (5) | click sul corpo → accendi/spegni il fascio | come sopra |
| Stampe sulla fune (galleria) | trascina in orizzontale ±1.1 m; a fondo corsa trascina l'altra fune | Click-drag su mesh → interpola X con clamp e trasferimento come nel sito |
| Telefono reception / PC | click → apre `https://wa.me/393803792891` | Click → *Launch URL* con lo stesso link |
| Saluto di Christian | avambraccio separato, oscillazione ±0.08 rad dal perno a metà avambraccio | Actor separato + Timeline seno sul suo pivot |
| Camera | orbit laterale ±45°, zoom rotella/pizzica/scroll touch; zoom-out completo resta nella stanza (ritorno al corridoio solo con pulsante ← Corridoio) | Pawn/Camera con limiti di rotazione, o CineCamera su matinee; uscita = pulsante/teleport dedicato |

## 6. Alternative

- **Solo web**: per la pubblicazione online resta il sito Three.js (responsive mobile incluso).
- **Pixel Streaming**: se vuoi UE nel browser devi streammare un progetto UE con
  Pixel Streaming — è il percorso inverso rispetto a questo export.
- **VR/AR**: dal GLB importato in UE puoi riusare la scena in progetti VR senza modifiche.
