# Handoff: Fitness Video Template Studio ("clipstack")

## Overview
A video-templating tool for fitness journey content. The user defines reusable layout templates (a 2×2 grid of exercise slots on a 9:16 canvas), drags workout clips from a library into slots, plays all clips simultaneously (synced start, play once), edits per-slot caption chips (exercise name + reps), and exports the composed grid as a single vertical MP4 (1080×1920) for Reels/Shorts/TikTok.

The core value: for each new day's video, the user only re-drops 4 clips into a saved template — no timeline editing.

## About the Design Files
`Fitness Template Studio.dc.html` is a **design reference created in HTML** — a working prototype showing intended look and behavior, not production code to copy directly. Recreate it in your target environment (e.g. React + Vite web app, or Electron/Tauri if desktop) using its established patterns. If no environment exists yet, a React SPA is the natural fit; the prototype's logic is already structured as one stateful component.

The one thing the prototype only SIMULATES is export: the render progress + MP4 download are fake. Production export is the main engineering task (see "Real export pipeline" below).

## Fidelity
**High-fidelity.** Colors, typography, spacing, radii, and interactions are final. Recreate pixel-perfectly.

## Screens / Views
Single screen: the Editor. Full-viewport, three regions in a column: top bar (56px), then a row of [clip library sidebar | stage].

### 1. Top bar
- 56px tall, background #fbfbfa, bottom border 1px #e4e4df, horizontal padding 20px, flex row, gap 20px.
- **Logo**: "clipstack" 16px/700, letter-spacing -0.02em, color #222524, trailing "." in accent green #2f9e7d.
- **Template tabs**: flex row, gap 6px. Each tab: 13px/600, padding 6px 12px, radius 8px.
  - Active: background #e6f5ef, text #1d6f56, 1px solid #2f9e7d.
  - Inactive: transparent background/border, text #6b6b66.
  - Click inactive tab → switch template (stops playback, resets progress). Click ACTIVE tab again → inline rename (input replaces tab, 120px wide, 1px solid #2f9e7d, radius 8px; Enter or blur commits).
  - "+ New" button: 1px dashed #c8c8c2, radius 8px, text #8a8a84; hover: text+border #2f9e7d. Creates "Template N" with 4 empty slots ("Exercise 1–4", reps "3×10") and activates it.
- Right side: spacer, then "9:16 · Reels / Shorts" 12px #9a9a94, then **Export video** button: 13px/600, padding 9px 18px, background #222524, white text, radius 9px; hover background #000.

### 2. Clip library (left sidebar)
- 264px wide, background #fbfbfa, right border 1px #e4e4df, flex column.
- Header "CLIP LIBRARY": 12px/600, uppercase, letter-spacing 0.06em, #8a8a84, padding 16px 16px 10px.
- **Upload dropzone**: margin 0 16px, 1.5px dashed #d0d0ca, radius 12px, padding 16px 12px, centered column, gap 6px, text #8a8a84 ("⬆" + "Drop videos here / or click to browse" 12.5px/500). Hover: border+text #2f9e7d. Click opens file picker (video/*, multiple); dropping files onto it adds them. New clips prepend to the list.
- **Clip list**: scrollable, padding 12px 16px 16px, column gap 10px. Each card: flex row, gap 10px, padding 8px, white background, 1px solid #e8e8e3, radius 10px, cursor grab; hover: border #2f9e7d + shadow 0 2px 8px rgba(47,158,125,0.12); entrance animation fadeUp 0.25s (translateY 8px→0, fade).
  - Thumbnail 46×62, radius 6px: real clips show a muted \`<video preload="metadata">\` frame; sample clips show a 45° stripe pattern.
  - Name 12.5px/600 single-line ellipsis; duration below 11px #9a9a94 as "m:ss" (+ " · sample" for placeholders).
  - Delete ✕ 14px #c4c4be, hover #d0604f — removes clip AND clears it from any slot in any template.
- Footer hint, top border 1px #ecece7, padding 12px 16px, 11.5px #a0a09a: "Drag a clip onto a slot. Drag between slots to swap."

### 3. Stage (center)
- Flex-fills; centers a column (gap 16px) of phone canvas + playback bar, padding 20px.
- **Phone canvas**: height min(72vh, 640px), aspect-ratio 9/16, background #101312, radius 22px, shadow 0 12px 40px rgba(20,30,26,0.18).
- **Slot grid**: absolutely inset 10px inside the canvas, radius 14px, overflow hidden, gap 5px. Two layouts (a user-facing setting):
  - \`corners\` (default): 2×2, equal cells. Slot order: 0 top-left (Pull ups), 1 top-right (Push ups), 2 bottom-left (Squats), 3 bottom-right (Sit ups).
  - \`feature\`: rows 1.7fr/1fr, cols 1fr×3; slot 0 spans the full top row, slots 1–3 across the bottom.
- **Slot, empty state**: cell background #151918; inset-6px 1.5px dashed rgba(255,255,255,0.22) radius-8px frame; centered label (11px/600 rgba(255,255,255,0.75)) + "drop clip here" (10px rgba(255,255,255,0.4)).
- **Slot, filled**: video covers cell (object-fit cover, muted, playsInline). Draggable (grab cursor) to swap with another slot. Top-right clear button: 20px circle, rgba(0,0,0,0.45), white ✕ 11px; hover rgba(208,96,79,0.9). Bottom progress bar 3px in accent green, width = clip elapsed/duration.
- **Caption chip** (per slot, toggleable globally): bottom-left, inset 6px/8px, pill radius 20px, background rgba(0,0,0,0.55) + backdrop-blur 4px, padding 4px 8px, flex gap 5px. Exercise name 10.5px/600 white; reps 10.5px in mint #8ee6c6. Click → inline edit: two borderless inputs (name 70px white, reps 36px mint, 1px bottom border rgba(255,255,255,0.4)); Enter/Escape/blur commits.
- **Drag-over affordance**: slot shows inset 2px solid #2f9e7d outline while a drag hovers it.
- **Drop rules**: library clip → assigns to slot; slot→slot → swap clipIds; OS video file dropped directly on a slot → added to library AND assigned.

### 4. Playback bar
- Width matches canvas (min(72vh,640px)), background #fbfbfa, 1px solid #e4e4df, radius 14px, padding 10px 16px, flex row gap 14px.
- Play button: 13px/600, padding 9px 16px, radius 9px, white text; background accent #2f9e7d when ≥1 slot filled, else #d8d8d3 disabled. Label: "▶ Play all" → while playing "↻ Restart" → after end "↻ Replay".
- Progress track: flex-1, 5px tall, #e8e8e3, radius 3px; accent fill width = elapsed/total.
- Time "e:ss / t:ss" 12px #8a8a84 tabular-nums. Total = max of filled-slot clip durations.

### 5. Export modal
- Overlay rgba(20,24,22,0.45), centered card 340px, white, radius 16px, padding 28px, shadow 0 20px 60px rgba(0,0,0,0.25), fadeUp entrance.
- **Rendering phase**: title "Rendering video…" 15px/700; stage line 12.5px #8a8a84 cycling by progress: <35% "Compositing 4 clips…", <70% "Burning in captions…", else "Encoding 1080×1920 H.264…"; 8px progress bar (track #eee, accent fill); percent readout.
- **Done phase**: 44px circle #e2f4ec with ✓ #2f9e7d; filename \`<Template_Name>_<YYYY-MM-DD>.mp4\` 15px/700; meta "1080 × 1920 · MP4 · <duration>" 12.5px #8a8a84; full-width download button (padding 11px, radius 9px, accent bg, white 13.5px/600) → after click becomes "✓ Saved to device" (bg #e2f4ec, text #1d6f56). "Close" text button below, 12.5px #9a9a94, hover #222524.

## Interactions & Behavior
- **Playback**: Play sets all slot videos to currentTime 0 and plays them simultaneously; a 100ms tick advances \`elapsed\`; per-slot progress caps at that clip's own duration (shorter clips finish early and hold); playback stops (ended state) at total duration. Clips play once — no loop. Videos stay muted.
- **Duration**: placeholder clips carry fake durations (7–12s); real clips update duration from loadedmetadata.
- **Template switch** stops playback and resets progress; slot assignments persist per template.
- **Export** stops playback, opens modal, progress advances ~2–6% every 90ms.
- Transitions: progress bars width 0.1s linear (export bar 0.2s); stripe animation on placeholder slot fills pauses when not playing.

## State Management
- \`clips: [{id, name, dur, url|null, hue}]\` — url null ⇒ sample placeholder.
- \`templates: [{id, name, slots: [{label, reps, clipId|null}] }]\` (4 slots each), \`activeT\`.
- UI state: \`renamingT\`, \`editingSlot\`, \`dragOverPos\`, \`playing/ended/elapsed\`, export modal state.
- Drag payload: \`{type:'lib', clipId}\` or \`{type:'slot', pos}\`.
- **Production additions**: persist templates + clip library (IndexedDB for File blobs; localStorage is not enough for video), revoke object URLs on delete.

## Real export pipeline (replaces the simulation)
Recommended web approach: draw the 4 \`<video>\` elements into a 1080×1920 \`<canvas>\` per frame (requestVideoFrameCallback), overlay caption chips (canvas text or pre-rendered), capture with \`canvas.captureStream(30)\` + MediaRecorder (H.264/MP4 where supported, else WebM + ffmpeg.wasm remux). Alternatively run ffmpeg.wasm with an xstack filter for exact grid compositing. Keep the three-stage progress copy from the design.

## Design Tokens
Colors:
- Accent green #2f9e7d (hover deep #227a60, dark text-on-tint #1d6f56, tint bg #e6f5ef / #e2f4ec, mint-on-dark #8ee6c6)
- Ink #222524; grays: #6b6b66, #8a8a84, #9a9a94, #a0a09a, #c4c4be, #c8c8c2, #d0d0ca, #d8d8d3
- Surfaces: page #f2f2ef, panel #fbfbfa, white cards; borders #e4e4df, #e8e8e3, #ecece7; tracks #e8e8e3 / #eee
- Canvas darks: #101312 (phone), #151918 (slot); danger #d0604f
- Placeholder stripes: oklch(0.82 0.05 H) / oklch(0.87 0.04 H) light, oklch(0.45 0.06 H) / oklch(0.5 0.05 H) in-slot, hue H per clip
Typography: Instrument Sans (Google Fonts), weights 400–700. Sizes used: 16, 15, 13.5, 13, 12.5, 12, 11.5, 11, 10.5, 10px. Monospace (ui-monospace/Menlo) only for in-slot placeholder filename tags.
Radii: 22 (phone), 16 (modal), 14 (grid, playback bar), 12 (dropzone), 10 (clip card), 9 (buttons), 8 (tabs, empty-slot frame), 6 (thumbs), 5 (tags), pill 20 (chips), circle.
Shadows: 0 12px 40px rgba(20,30,26,0.18) phone; 0 20px 60px rgba(0,0,0,0.25) modal; 0 2px 8px rgba(47,158,125,0.12) card hover.
Motion: fadeUp 0.25s ease (8px rise + fade); stripes 0.8s linear infinite; width transitions 0.1–0.2s.

## Assets
None — no images or icon fonts. Glyphs are unicode text (⬆ ✕ ▶ ↻ ✓ ⬇). Font loaded from Google Fonts.

## Files
- \`Fitness Template Studio.dc.html\` — the full prototype (markup + logic in one file). Read it for exact styles and handler logic.
