/**
 * Real export pipeline: composites the filled slot videos onto a 1080×1920
 * canvas (same geometry as the preview grid at 3× scale), burns in the
 * caption chips, and records the canvas with captureStream + MediaRecorder.
 * MP4 (H.264) is used where the browser supports it, otherwise WebM.
 */

const W = 1080;
const H = 1920;
// preview: canvas inset 10px / gap 5px / grid radius 14px at 640px tall → ×3 at 1920
const INSET = 30;
const GAP = 15;
const GRID_R = 42;

const MIME_CANDIDATES = [
  { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
  { mime: 'video/mp4', ext: 'mp4' },
  { mime: 'video/webm;codecs=h264', ext: 'webm' },
  { mime: 'video/webm;codecs=vp9', ext: 'webm' },
  { mime: 'video/webm', ext: 'webm' },
];

export function slotRects(layout) {
  const aw = W - INSET * 2;
  const ah = H - INSET * 2;
  if (layout === 'feature') {
    // rows 1.7fr / 1fr, top slot spans all three bottom columns
    const h0 = ((ah - GAP) * 1.7) / 2.7;
    const h1 = ah - GAP - h0;
    const cw = (aw - GAP * 2) / 3;
    const y1 = INSET + h0 + GAP;
    return [
      { x: INSET, y: INSET, w: aw, h: h0 },
      { x: INSET, y: y1, w: cw, h: h1 },
      { x: INSET + cw + GAP, y: y1, w: cw, h: h1 },
      { x: INSET + (cw + GAP) * 2, y: y1, w: cw, h: h1 },
    ];
  }
  const cw = (aw - GAP) / 2;
  const ch = (ah - GAP) / 2;
  return [
    { x: INSET, y: INSET, w: cw, h: ch },
    { x: INSET + cw + GAP, y: INSET, w: cw, h: ch },
    { x: INSET, y: INSET + ch + GAP, w: cw, h: ch },
    { x: INSET + cw + GAP, y: INSET + ch + GAP, w: cw, h: ch },
  ];
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function prepareVideo(url) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.src = url;
    const ready = () => resolve(v);
    v.addEventListener('loadeddata', ready, { once: true });
    v.addEventListener('error', () => reject(new Error('Could not load a clip for export.')), { once: true });
    setTimeout(() => {
      if (v.readyState >= 2) resolve(v);
      else reject(new Error('A clip took too long to load.'));
    }, 15000);
  });
}

function drawCover(ctx, v, r) {
  const vw = v.videoWidth;
  const vh = v.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(r.w / vw, r.h / vh);
  const sw = r.w / scale;
  const sh = r.h / scale;
  ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, r.x, r.y, r.w, r.h);
}

// preview chip at ×3: left 18, bottom 24, pad 12/24, gap 15, font 31.5px, height ≈62
const CHIP = { left: 18, bottom: 24, padX: 24, gap: 15, font: 31.5, h: 62 };
const CHIP_FONT_NAME = `600 ${CHIP.font}px "Instrument Sans", Helvetica, sans-serif`;
const CHIP_FONT_REPS = `400 ${CHIP.font}px "Instrument Sans", Helvetica, sans-serif`;

function makeChip(ctx, slot, r) {
  const label = slot.label || '';
  const reps = slot.reps || '';
  if (!label && !reps) return null;
  ctx.font = CHIP_FONT_NAME;
  const nameW = label ? ctx.measureText(label).width : 0;
  ctx.font = CHIP_FONT_REPS;
  const repsW = reps ? ctx.measureText(reps).width : 0;
  const w = Math.min(CHIP.padX * 2 + nameW + (label && reps ? CHIP.gap : 0) + repsW, r.w - 36);
  return { x: r.x + CHIP.left, y: r.y + r.h - CHIP.bottom - CHIP.h, w, h: CHIP.h, label, reps, nameW };
}

function drawChip(ctx, ch) {
  ctx.save();
  roundRectPath(ctx, ch.x, ch.y, ch.w, ch.h, ch.h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  ctx.clip();
  ctx.textBaseline = 'middle';
  const ty = ch.y + ch.h / 2 + 2;
  ctx.font = CHIP_FONT_NAME;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(ch.label, ch.x + CHIP.padX, ty);
  ctx.font = CHIP_FONT_REPS;
  ctx.fillStyle = '#8ee6c6';
  ctx.fillText(ch.reps, ch.x + CHIP.padX + ch.nameW + (ch.label ? CHIP.gap : 0), ty);
  ctx.restore();
}

/**
 * @param slots   four {label, reps, clip|null}; clip = {url, dur}
 * @param ctl     {cancelled:boolean} — set true to abort
 * @returns       {blob, ext}
 */
export async function exportVideo({ slots, layout, showChips, onProgress, ctl }) {
  if (typeof MediaRecorder === 'undefined') throw new Error('Video recording is not supported in this browser.');
  const choice = MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m.mime));
  if (!choice) throw new Error('No supported recording format found.');

  try {
    await Promise.all([
      document.fonts.load(CHIP_FONT_NAME),
      document.fonts.load(CHIP_FONT_REPS),
    ]);
  } catch { /* fall back to system font */ }

  const entries = slots.map((s, i) => ({ ...s, pos: i })).filter((s) => s.clip);
  if (!entries.length) throw new Error('No clips to export.');

  const videos = await Promise.all(entries.map((e) => prepareVideo(e.clip.url)));
  const rects = slotRects(layout);
  const videoBySlot = {};
  entries.forEach((e, i) => { videoBySlot[e.pos] = videos[i]; });
  const total = entries.reduce((d, e, i) => {
    const v = videos[i];
    const vd = isFinite(v.duration) && v.duration ? v.duration : e.clip.dur || 8;
    return Math.max(d, vd);
  }, 0);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const chips = showChips ? slots.map((s, i) => makeChip(ctx, s, rects[i])).filter(Boolean) : [];

  const draw = () => {
    ctx.fillStyle = '#101312';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    roundRectPath(ctx, INSET, INSET, W - INSET * 2, H - INSET * 2, GRID_R);
    ctx.clip();
    rects.forEach((r, i) => {
      ctx.fillStyle = '#151918';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const v = videoBySlot[i];
      if (v) drawCover(ctx, v, r);
    });
    chips.forEach((ch) => drawChip(ctx, ch));
    ctx.restore();
  };

  let recorder = null;
  try {
    draw();
    const stream = canvas.captureStream(30);
    recorder = new MediaRecorder(stream, { mimeType: choice.mime, videoBitsPerSecond: 12_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise((res, rej) => {
      recorder.onstop = res;
      recorder.onerror = (ev) => rej(ev.error || new Error('Recording failed.'));
    });
    recorder.start(250);

    await Promise.all(videos.map((v) => { v.currentTime = 0; return v.play().catch(() => {}); }));
    const t0 = performance.now();
    // timer-driven (not rAF) so the export keeps progressing if the tab is backgrounded
    await new Promise((resolve, reject) => {
      const iv = setInterval(() => {
        if (ctl && ctl.cancelled) {
          clearInterval(iv);
          reject(Object.assign(new Error('Export cancelled'), { cancelled: true }));
          return;
        }
        const elapsed = (performance.now() - t0) / 1000;
        draw();
        if (onProgress) onProgress(Math.min(0.97, elapsed / total));
        if (elapsed >= total) {
          clearInterval(iv);
          resolve();
        }
      }, 1000 / 30);
    });

    recorder.stop();
    await stopped;
    if (onProgress) onProgress(1);
    return { blob: new Blob(chunks, { type: choice.mime.split(';')[0] }), ext: choice.ext };
  } finally {
    if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch { /* already stopped */ } }
    videos.forEach((v) => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* detached */ } });
  }
}
