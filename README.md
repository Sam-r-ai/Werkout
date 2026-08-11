# clipstack — Fitness Video Template Studio

A template-based grid compositor for fitness journey videos. Save named layout
templates (4 exercise slots on a 9:16 canvas), drag clips from your library into
slots, preview everything playing in sync, edit caption chips inline, and export
a single vertical 1080×1920 video for Reels / Shorts / TikTok.

The full design spec lives in [design_handoff/README.md](design_handoff/README.md);
the hi-fi HTML prototype is `design_handoff/Fitness Template Studio.dc.html`.

## Run

```sh
npm install
npm run dev
```

## Features

- **Templates** — switch via tabs, click the active tab again to rename inline,
  `+ New` creates a fresh 4-slot template. Slot assignments persist per template.
- **Clip library** — upload via file picker or drag-and-drop; real video
  thumbnails; deleting a clip clears it from every template.
- **Drag & drop** — library → slot assigns, slot → slot swaps, and an OS video
  file dropped straight onto a slot is uploaded *and* assigned in one move.
- **Layouts** — `Corners` (2×2) and `Feature` (1 big top + 3 bottom), toggled in
  the top bar. Caption chips can be toggled globally.
- **Preview** — all clips start together and play once (no loop); shorter clips
  hold their last frame; total duration is the longest filled clip.
- **Persistence** — clips (as blobs) and templates live in IndexedDB; layout /
  caption / active-template prefs in localStorage.
- **Export** — real pipeline: the slot videos are composited per-frame onto a
  1080×1920 canvas with caption chips burned in, recorded via
  `canvas.captureStream` + `MediaRecorder`. MP4 (H.264) where the browser
  supports it (Chrome/Edge/Safari); falls back to WebM otherwise and names the
  file accordingly.

## Stack

React 19 + Vite, plain CSS with the design tokens as CSS variables. No other
runtime dependencies.
