import { useRef, useState } from 'react';
import { fmt } from '../lib/format.js';

export default function Library({ clips, onAddFiles, onDeleteClip, onClipDragStart, onClipMeta }) {
  const fileRef = useRef(null);
  const [dragover, setDragover] = useState(false);

  return (
    <div className="library">
      <div className="lib-header">Clip library</div>
      <div
        className={`dropzone${dragover ? ' dragover' : ''}`}
        onClick={() => fileRef.current && fileRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDragover(true); }}
        onDragLeave={() => setDragover(false)}
        onDrop={(e) => { e.preventDefault(); setDragover(false); onAddFiles(e.dataTransfer.files); }}
      >
        <div className="dropzone-arrow">⬆</div>
        <div className="dropzone-text">Drop videos here<br />or click to browse</div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => { onAddFiles(e.target.files); e.target.value = ''; }}
      />
      <div className="clip-list">
        {clips.map((c) => (
          <div key={c.id} className="clip-card" draggable onDragStart={(e) => onClipDragStart(c.id, e)}>
            <video
              className="clip-thumb"
              src={c.url}
              muted
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => onClipMeta(c.id, e.target.duration)}
            />
            <div className="clip-info">
              <div className="clip-name">{c.name}</div>
              <div className="clip-dur">{fmt(c.dur)}</div>
            </div>
            <button className="clip-delete" title="Remove clip" onClick={() => onDeleteClip(c.id)}>✕</button>
          </div>
        ))}
      </div>
      <div className="lib-footer">Drag a clip onto a slot. Drag between slots to swap.</div>
    </div>
  );
}
