import { fmt } from '../lib/format.js';

export default function PlaybackBar({ canPlay, playing, ended, elapsed, total, onPlay }) {
  const label = playing ? '↻ Restart' : ended ? '↻ Replay' : '▶ Play all';
  const prog = total ? Math.min(1, elapsed / total) : 0;
  return (
    <div className="playbar">
      <button className="btn-play" disabled={!canPlay} onClick={onPlay}>{label}</button>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${prog * 100}%` }} />
      </div>
      <div className="time">{fmt(elapsed)} / {fmt(total)}</div>
    </div>
  );
}
