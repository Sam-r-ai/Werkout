import { fmt } from '../lib/format.js';

export default function ExportModal({ exp, filledCount, onDownload, onClose }) {
  if (!exp) return null;
  return (
    <div className="modal-overlay">
      <div className="modal-card">
        {exp.phase === 'rendering' && (
          <>
            <div className="modal-title">Rendering video…</div>
            <div className="modal-stage">
              {exp.pct < 35
                ? `Compositing ${filledCount} clip${filledCount === 1 ? '' : 's'}…`
                : exp.pct < 70
                  ? 'Burning in captions…'
                  : 'Encoding 1080×1920 H.264…'}
            </div>
            <div className="export-track">
              <div className="export-fill" style={{ width: `${exp.pct}%` }} />
            </div>
            <div className="export-pct">{Math.round(exp.pct)}%</div>
          </>
        )}
        {exp.phase === 'done' && (
          <>
            <div className="done-check">✓</div>
            <div className="done-name">{exp.name}</div>
            <div className="done-meta">1080 × 1920 · {exp.ext.toUpperCase()} · {fmt(exp.dur)}</div>
            <button className={`btn-download${exp.saved ? ' saved' : ''}`} onClick={onDownload}>
              {exp.saved ? '✓ Saved to device' : `⬇ Download ${exp.ext.toUpperCase()}`}
            </button>
          </>
        )}
        {exp.phase === 'error' && (
          <>
            <div className="modal-title">Export failed</div>
            <div className="modal-stage">{exp.message}</div>
          </>
        )}
        <button className="btn-close" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
