# clipstack — Fitness Video Template Studio

Read `design_handoff/README.md` first — it is the complete spec. `design_handoff/Fitness Template Studio.dc.html` is the hi-fi HTML design reference (prototype, not production code).

## What this app is
A template-based grid compositor for fitness journey videos. Users save named layout templates (4 exercise slots on a 9:16 canvas), drag clips from a library into slots, preview all clips playing simultaneously (synced start, play once, muted), edit caption chips (exercise + reps), and export one 1080×1920 MP4.

## Product rules (do not drift)
- Vertical 9:16 only; canvas previews at min(72vh, 640px).
- Default template "Daily Check-in": Pull ups top-left, Push ups top-right, Squats bottom-left, Sit ups bottom-right.
- Two grid layouts: `corners` (2×2) and `feature` (1 big top + 3 bottom). Slot count is 4.
- Playback: all clips start together, each plays ONCE (no loop); shorter clips hold their last frame; total duration = longest filled clip.
- Drag interactions: library→slot assigns, slot→slot swaps, OS file→slot uploads AND assigns, OS file→library uploads.
- Templates persist their slot assignments when switching; deleting a clip clears it from every template.
- Caption chips and template names are edited inline, never via modals.

## Design
Hi-fi spec in the handoff README (tokens, exact hex, sizes, radii, shadows, motion). Aesthetic: clean, calm, light editor. Accent #2f9e7d on warm gray surfaces (#f2f2ef / #fbfbfa), ink #222524, font Instrument Sans. No gradients, no emoji in UI chrome. Match the prototype pixel-perfectly.

## Tech
- React SPA (Vite). No CSS framework needed — styles are simple; CSS modules or plain CSS fine. Keep the design tokens as CSS variables.
- Clip storage: object URLs at runtime; persist library + templates in IndexedDB (video File blobs) — localStorage only for lightweight prefs. Revoke object URLs on delete.
- Export: replace the prototype's simulated render with a real pipeline — 1080×1920 canvas compositing of the slot videos via requestVideoFrameCallback + captureStream + MediaRecorder (or ffmpeg.wasm xstack). Burn caption chips into the output. Keep the 3-stage progress UX ("Compositing…", "Burning in captions…", "Encoding…").
- Muted autoplay only (browser policy); videos need `playsInline muted`.

## Milestones
1. Static editor shell matching the design (top bar, library, canvas, playback bar).
2. Clip library: upload (picker + drop), placeholder-free real thumbnails, delete.
3. Drag & drop assign/swap + caption chip editing + template tabs (switch/rename/create).
4. Synced preview playback with per-slot + total progress.
5. Persistence (IndexedDB).
6. Real MP4 export.
