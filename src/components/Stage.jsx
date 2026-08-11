export default function Stage({ slots, layout, showChips, playing, ended, elapsed, editingSlot, dragOverPos, actions }) {
  const place = (i) =>
    layout === 'feature'
      ? i === 0
        ? { gridColumn: '1 / 4', gridRow: 1 }
        : { gridColumn: i, gridRow: 2 }
      : { gridColumn: (i % 2) + 1, gridRow: Math.floor(i / 2) + 1 };

  return (
    <div className="phone">
      <div className={`grid ${layout}`}>
        {slots.map((s, i) => {
          const c = s.clip;
          const prog = (playing || ended) && c ? Math.min(1, elapsed / (c.dur || 8)) : 0;
          return (
            <div
              key={i}
              className={`slot${dragOverPos === i ? ' dragover' : ''}`}
              style={place(i)}
              onDragOver={(e) => { e.preventDefault(); actions.onDragOver(i); }}
              onDragLeave={() => actions.onDragLeave(i)}
              onDrop={(e) => actions.onDrop(i, e)}
            >
              {c ? (
                <div className="slot-filled" draggable onDragStart={(e) => actions.onSlotDragStart(i, e)}>
                  <video
                    className="slot-video"
                    src={c.url}
                    muted
                    playsInline
                    preload="metadata"
                    ref={(el) => actions.setVideoRef(i, el)}
                    onLoadedMetadata={(e) => actions.onMeta(c.id, e.target.duration)}
                  />
                  <button className="slot-clear" title="Clear slot" onClick={() => actions.onClear(i)}>✕</button>
                  <div className="slot-progress" style={{ width: `${prog * 100}%` }} />
                </div>
              ) : (
                <div className="slot-empty">
                  <div className="slot-empty-label">{s.label}</div>
                  <div className="slot-empty-hint">drop clip here</div>
                </div>
              )}
              {showChips && (
                <div className="chip" title="Click to edit label" onClick={() => actions.onChipClick(i)}>
                  {editingSlot === i ? (
                    <>
                      <input
                        className="chip-input name"
                        value={s.label}
                        autoFocus
                        onChange={(e) => actions.onLabelChange(i, e.target.value)}
                        onKeyDown={actions.onEditKey}
                        onBlur={actions.onEditBlur}
                      />
                      <input
                        className="chip-input reps"
                        value={s.reps}
                        onChange={(e) => actions.onRepsChange(i, e.target.value)}
                        onKeyDown={actions.onEditKey}
                        onBlur={actions.onEditBlur}
                      />
                    </>
                  ) : (
                    <>
                      <span className="chip-name">{s.label}</span>
                      <span className="chip-reps">{s.reps}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
