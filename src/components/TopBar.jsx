export default function TopBar({
  templates, activeT, renamingT,
  onTabClick, onRename, onRenameDone, onAddTemplate,
  layout, onLayout, showChips, onToggleChips, onExport,
}) {
  return (
    <div className="topbar">
      <div className="logo">clipstack<span>.</span></div>
      <div className="tabs">
        {templates.map((t) =>
          renamingT === t.id ? (
            <input
              key={t.id}
              className="tab-rename"
              value={t.name}
              autoFocus
              onFocus={(e) => e.target.select()}
              onChange={(e) => onRename(t.id, e.target.value)}
              onBlur={onRenameDone}
              onKeyDown={(e) => { if (e.key === 'Enter') onRenameDone(); }}
            />
          ) : (
            <button
              key={t.id}
              className={`tab${t.id === activeT ? ' active' : ''}`}
              title="Click again to rename"
              onClick={() => onTabClick(t.id)}
            >
              {t.name}
            </button>
          )
        )}
        <button className="btn-new" onClick={onAddTemplate}>+ New</button>
      </div>
      <div className="spacer" />
      <div className="seg" role="group" aria-label="Grid layout">
        <button className={`seg-btn${layout === 'corners' ? ' active' : ''}`} onClick={() => onLayout('corners')}>Corners</button>
        <button className={`seg-btn${layout === 'feature' ? ' active' : ''}`} onClick={() => onLayout('feature')}>Feature</button>
      </div>
      <div className="seg">
        <button className={`seg-btn${showChips ? ' active' : ''}`} onClick={onToggleChips}>Captions</button>
      </div>
      <div className="ratio-note">9:16 · Reels / Shorts</div>
      <button className="btn-export" onClick={onExport}>Export video</button>
    </div>
  );
}
