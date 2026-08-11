import { useEffect, useRef, useState } from 'react';
import TopBar from './components/TopBar.jsx';
import Library from './components/Library.jsx';
import Stage from './components/Stage.jsx';
import PlaybackBar from './components/PlaybackBar.jsx';
import ExportModal from './components/ExportModal.jsx';
import { loadAll, putClip, deleteClip as dbDeleteClip, putTemplate } from './lib/db.js';
import { exportVideo } from './lib/exporter.js';

function defaultTemplate() {
  return {
    id: crypto.randomUUID(),
    name: 'Daily Check-in',
    createdAt: Date.now(),
    slots: [
      { label: 'Pull ups', reps: '3×8', clipId: null },
      { label: 'Push ups', reps: '3×15', clipId: null },
      { label: 'Squats', reps: '3×20', clipId: null },
      { label: 'Sit ups', reps: '3×25', clipId: null },
    ],
  };
}

function newTemplate(n) {
  return {
    id: crypto.randomUUID(),
    name: `Template ${n}`,
    createdAt: Date.now(),
    slots: [1, 2, 3, 4].map((i) => ({ label: `Exercise ${i}`, reps: '3×10', clipId: null })),
  };
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [clips, setClips] = useState([]); // {id, name, dur, blob, url, createdAt}
  const [templates, setTemplates] = useState([]);
  const [activeT, setActiveT] = useState(null);
  const [renamingT, setRenamingT] = useState(null);
  const [editingSlot, setEditingSlot] = useState(-1);
  const [dragOverPos, setDragOverPos] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [layout, setLayout] = useState(() => (localStorage.getItem('clipstack:layout') === 'feature' ? 'feature' : 'corners'));
  const [showChips, setShowChips] = useState(() => localStorage.getItem('clipstack:chips') !== '0');
  const [exp, setExp] = useState(null); // null | {phase:'rendering',pct} | {phase:'done',...} | {phase:'error',message}

  const clipsRef = useRef([]);
  clipsRef.current = clips;
  const vidsRef = useRef({}); // slot pos -> <video>
  const dragRef = useRef(null); // {type:'lib',clipId} | {type:'slot',pos}
  const tickRef = useRef(null);
  const elapsedRef = useRef(0);
  const exportCtl = useRef(null);

  // ---- load persisted state ----
  useEffect(() => {
    (async () => {
      const { clips: storedClips, templates: storedTemplates } = await loadAll();
      const cs = storedClips.map((c) => ({ ...c, url: URL.createObjectURL(c.blob) }));
      let ts = storedTemplates;
      if (!ts.length) {
        ts = [defaultTemplate()];
        await putTemplate(ts[0]);
      }
      setClips(cs);
      setTemplates(ts);
      const saved = localStorage.getItem('clipstack:activeT');
      setActiveT(ts.some((t) => t.id === saved) ? saved : ts[0].id);
      setReady(true);
    })().catch(console.error);
  }, []);

  // ---- persist templates (debounced — caption edits fire per keystroke) ----
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      templates.forEach((t) => putTemplate(t).catch(console.error));
    }, 250);
    return () => clearTimeout(id);
  }, [templates, ready]);

  useEffect(() => { if (ready && activeT) localStorage.setItem('clipstack:activeT', activeT); }, [activeT, ready]);
  useEffect(() => { localStorage.setItem('clipstack:layout', layout); }, [layout]);
  useEffect(() => { localStorage.setItem('clipstack:chips', showChips ? '1' : '0'); }, [showChips]);
  useEffect(() => () => clearInterval(tickRef.current), []);

  const activeTemplate = templates.find((t) => t.id === activeT);
  const clipById = (id) => clips.find((c) => c.id === id) || null;
  const slotVMs = activeTemplate ? activeTemplate.slots.map((s) => ({ label: s.label, reps: s.reps, clip: clipById(s.clipId) })) : [];
  const filledCount = slotVMs.filter((s) => s.clip).length;
  const totalDur = slotVMs.reduce((d, s) => (s.clip ? Math.max(d, s.clip.dur || 8) : d), 0);

  const updateSlots = (fn) =>
    setTemplates((ts) => ts.map((t) => (t.id === activeT ? { ...t, slots: fn(t.slots.map((s) => ({ ...s }))) } : t)));

  // ---- playback ----
  function stopPlayback(end) {
    clearInterval(tickRef.current);
    Object.values(vidsRef.current).forEach((v) => { try { v.pause(); } catch { /* detached */ } });
    setPlaying(false);
    setEnded(!!end);
  }

  function resetProgress() {
    elapsedRef.current = 0;
    setElapsed(0);
    setEnded(false);
  }

  function handlePlay() {
    if (!filledCount) return;
    clearInterval(tickRef.current);
    resetProgress();
    setPlaying(true);
    Object.values(vidsRef.current).forEach((v) => {
      try { v.currentTime = 0; const p = v.play(); if (p) p.catch(() => {}); } catch { /* detached */ }
    });
    const D = totalDur;
    tickRef.current = setInterval(() => {
      elapsedRef.current += 0.1;
      if (elapsedRef.current >= D) {
        elapsedRef.current = D;
        setElapsed(D);
        stopPlayback(true);
      } else {
        setElapsed(elapsedRef.current);
      }
    }, 100);
  }

  // ---- templates ----
  function handleTabClick(id) {
    if (id === activeT) { setRenamingT(id); return; }
    stopPlayback(false);
    resetProgress();
    setEditingSlot(-1);
    setActiveT(id);
  }

  function handleAddTemplate() {
    const t = newTemplate(templates.length + 1);
    setTemplates((ts) => [...ts, t]);
    stopPlayback(false);
    resetProgress();
    setEditingSlot(-1);
    setActiveT(t.id);
  }

  const handleRename = (id, name) => setTemplates((ts) => ts.map((t) => (t.id === id ? { ...t, name } : t)));

  // ---- clips ----
  function addFiles(fileList, assignPos = null) {
    const files = [...fileList].filter((f) => f.type.startsWith('video/'));
    if (!files.length) return;
    const now = Date.now();
    const added = files.map((f, i) => ({
      id: crypto.randomUUID(),
      name: f.name,
      dur: 0,
      blob: f,
      url: URL.createObjectURL(f),
      createdAt: now + (files.length - i), // keep picker order, newest first in list
    }));
    setClips((cs) => [...added, ...cs]);
    added.forEach((c) => putClip({ id: c.id, name: c.name, dur: c.dur, blob: c.blob, createdAt: c.createdAt }).catch(console.error));
    if (assignPos != null) assignClip(assignPos, { type: 'lib', clipId: added[0].id });
  }

  function setClipDur(id, d) {
    if (!d || !isFinite(d)) return;
    const cur = clipsRef.current.find((c) => c.id === id);
    if (!cur || Math.abs((cur.dur || 0) - d) < 0.05) return;
    setClips((cs) => cs.map((c) => (c.id === id ? { ...c, dur: d } : c)));
    putClip({ id: cur.id, name: cur.name, dur: d, blob: cur.blob, createdAt: cur.createdAt }).catch(console.error);
  }

  function removeClip(id) {
    const c = clipsRef.current.find((x) => x.id === id);
    if (c && c.url) URL.revokeObjectURL(c.url);
    setClips((cs) => cs.filter((x) => x.id !== id));
    // clear from every template's slots
    setTemplates((ts) => ts.map((t) => ({ ...t, slots: t.slots.map((sl) => (sl.clipId === id ? { ...sl, clipId: null } : sl)) })));
    dbDeleteClip(id).catch(console.error);
  }

  // ---- drag & drop ----
  function assignClip(pos, payload) {
    updateSlots((slots) => {
      if (payload.type === 'lib') {
        slots[pos].clipId = payload.clipId;
      } else if (payload.type === 'slot' && payload.pos !== pos) {
        const a = slots[payload.pos].clipId;
        slots[payload.pos].clipId = slots[pos].clipId;
        slots[pos].clipId = a;
      }
      return slots;
    });
  }

  const stageActions = {
    onDragOver: (i) => { if (dragOverPos !== i) setDragOverPos(i); },
    onDragLeave: () => setDragOverPos(-1),
    onDrop: (i, e) => {
      e.preventDefault();
      setDragOverPos(-1);
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        const f = e.dataTransfer.files[0];
        if (f.type.startsWith('video/')) addFiles([f], i);
        return;
      }
      if (dragRef.current) {
        assignClip(i, dragRef.current);
        dragRef.current = null;
      }
    },
    onSlotDragStart: (i, e) => {
      dragRef.current = { type: 'slot', pos: i };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', 'clipstack-slot');
    },
    onClear: (i) => updateSlots((slots) => { slots[i].clipId = null; return slots; }),
    onChipClick: (i) => { if (editingSlot !== i) setEditingSlot(i); },
    onLabelChange: (i, v) => updateSlots((slots) => { slots[i].label = v; return slots; }),
    onRepsChange: (i, v) => updateSlots((slots) => { slots[i].reps = v; return slots; }),
    onEditKey: (e) => { if (e.key === 'Enter' || e.key === 'Escape') setEditingSlot(-1); },
    onEditBlur: (e) => {
      // keep editing while focus moves between the two chip inputs
      if (!(e.relatedTarget && e.relatedTarget.classList && e.relatedTarget.classList.contains('chip-input'))) setEditingSlot(-1);
    },
    setVideoRef: (i, el) => { if (el) vidsRef.current[i] = el; else delete vidsRef.current[i]; },
    onMeta: (id, d) => setClipDur(id, d),
  };

  const handleClipDragStart = (id, e) => {
    dragRef.current = { type: 'lib', clipId: id };
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', 'clipstack-clip');
  };

  // ---- export ----
  async function handleExport() {
    if (!activeTemplate || !filledCount) return;
    stopPlayback(false);
    setExp({ phase: 'rendering', pct: 0 });
    const ctl = { cancelled: false };
    exportCtl.current = ctl;
    try {
      const { blob, ext } = await exportVideo({
        slots: slotVMs,
        layout,
        showChips,
        ctl,
        onProgress: (p) => { if (!ctl.cancelled) setExp((x) => (x && x.phase === 'rendering' ? { ...x, pct: p * 100 } : x)); },
      });
      if (ctl.cancelled) return;
      setExp({
        phase: 'done',
        url: URL.createObjectURL(blob),
        ext,
        name: `${activeTemplate.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.${ext}`,
        dur: totalDur,
        saved: false,
      });
    } catch (err) {
      if (ctl.cancelled || (err && err.cancelled)) return;
      console.error(err);
      setExp({ phase: 'error', message: (err && err.message) || 'Something went wrong during export.' });
    }
  }

  function closeExport() {
    if (exportCtl.current) exportCtl.current.cancelled = true;
    setExp((x) => {
      if (x && x.phase === 'done' && x.url) URL.revokeObjectURL(x.url);
      return null;
    });
  }

  function downloadExport() {
    setExp((x) => {
      if (!x || x.phase !== 'done') return x;
      const a = document.createElement('a');
      a.href = x.url;
      a.download = x.name;
      a.click();
      return { ...x, saved: true };
    });
  }

  if (!ready || !activeTemplate) return null;

  return (
    <div className="app">
      <TopBar
        templates={templates}
        activeT={activeT}
        renamingT={renamingT}
        onTabClick={handleTabClick}
        onRename={handleRename}
        onRenameDone={() => setRenamingT(null)}
        onAddTemplate={handleAddTemplate}
        layout={layout}
        onLayout={setLayout}
        showChips={showChips}
        onToggleChips={() => setShowChips((v) => !v)}
        onExport={handleExport}
      />
      <div className="main">
        <Library
          clips={clips}
          onAddFiles={addFiles}
          onDeleteClip={removeClip}
          onClipDragStart={handleClipDragStart}
          onClipMeta={setClipDur}
        />
        <div className="stage">
          <Stage
            slots={slotVMs}
            layout={layout}
            showChips={showChips}
            playing={playing}
            ended={ended}
            elapsed={elapsed}
            editingSlot={editingSlot}
            dragOverPos={dragOverPos}
            actions={stageActions}
          />
          <PlaybackBar
            canPlay={filledCount > 0}
            playing={playing}
            ended={ended}
            elapsed={elapsed}
            total={totalDur}
            onPlay={handlePlay}
          />
        </div>
      </div>
      <ExportModal exp={exp} filledCount={filledCount} onDownload={downloadExport} onClose={closeExport} />
    </div>
  );
}
