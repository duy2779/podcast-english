import { href } from '../core/router';
import { episodeBadge, formatDuration } from '../core/format';
import { toggle, usePlayer } from '../player/engine';
import { PauseIcon, PlayIcon } from './ui';

export function MiniPlayer() {
  const p = usePlayer();
  if (!p.id) return null;
  const pct = p.duration > 0 ? Math.min(100, (p.time / p.duration) * 100) : 0;
  return (
    <div class="mini">
      <a class="mini-link" href={`${href('player')}?id=${encodeURIComponent(p.id)}`} aria-label={`Mở trình phát: ${p.title}`}>
        <span class="mini-badge" aria-hidden="true">{episodeBadge(p.title)}</span>
        <span class="mini-body">
          <span class="mini-title">{p.title}</span>
          <span class="mini-time">
            {formatDuration(p.time)} / {formatDuration(p.duration)}
          </span>
        </span>
      </a>
      <button class="icon-btn" onClick={toggle} aria-label={p.playing ? 'Tạm dừng' : 'Phát'}>
        {p.playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <span class="mini-bar" aria-hidden="true" style={{ width: `${pct}%` }} />
    </div>
  );
}
