import { useEffect, useState } from 'preact/hooks';
import { href, routeParam } from '../core/router';
import { episodeBadge, formatDuration } from '../core/format';
import { SKIP_SECONDS } from '../core/playback';
import { load, seek, skip, toggle, usePlayer } from '../player/engine';
import { previewWindow } from '../core/sync';
import { usePosition } from '../player/usePosition';
import { LineText, lineState } from './TranscriptLine';
import { PauseIcon, PlayIcon, Placeholder } from './ui';
import { TrackButton } from './TrackButtons';

export function Player() {
  const p = usePlayer();
  const wanted = routeParam(location.hash, 'id');
  const [missing, setMissing] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);

  useEffect(() => {
    if (wanted) load(wanted).then((ok) => setMissing(!ok));
  }, [wanted]);

  const notFound = missing || (!wanted && !p.id);
  const ready = !notFound && (!wanted || p.id === wanted);
  const time = drag ?? p.time;
  const dur = p.duration;
  const pct = dur > 0 ? Math.min(100, (time / dur) * 100) : 0;
  const badge = episodeBadge(p.title);
  const segs = p.transcript?.segments;
  const pos = usePosition(segs);

  return (
    <main class="screen player">
      <div class="topbar">
        <a class="icon-btn edge-l" href={href('library')} aria-label="Thu nhỏ trình phát">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
        </a>
        <div class="eyebrow">Đang phát</div>
        <span class="icon-btn" aria-hidden="true" />
      </div>

      {notFound && <Placeholder>Không tìm thấy tập này. Quay lại Thư viện để chọn tập khác.</Placeholder>}

      {ready && (
        <>
          <div class="cover" aria-hidden="true">
            <div class="cover-label">TẬP</div>
            <div class={`cover-num${badge.length > 3 ? ' long' : ''}`}>{badge}</div>
          </div>

          <div class="np-head">
            <h1 class="np-title">{p.title}</h1>
            <div class="np-sub">{formatDuration(dur)}</div>
          </div>

          <div class="seek">
            <input
              type="range"
              min={0}
              max={dur || 0}
              step={0.1}
              value={time}
              style={{ '--p': `${pct}%` }}
              aria-label="Vị trí phát"
              aria-valuetext={`${formatDuration(time)} trên ${formatDuration(dur)}`}
              onInput={(e) => setDrag(Number((e.currentTarget as HTMLInputElement).value))}
              onChange={(e) => {
                seek(Number((e.currentTarget as HTMLInputElement).value));
                setDrag(null);
              }}
            />
            <div class="seek-times">
              <span>{formatDuration(time)}</span>
              <span>-{formatDuration(Math.max(0, dur - time))}</span>
            </div>
          </div>

          <div class="controls player-controls">
            <TrackButton dir="prev" id={p.id} route="player" />
            <button class="skip" onClick={() => skip(-SKIP_SECONDS)} aria-label="Lùi 15 giây">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /></svg>
              <span>15</span>
            </button>
            <button class="play-big" onClick={toggle} aria-label={p.playing ? 'Tạm dừng' : 'Phát'}>
              {p.playing ? <PauseIcon size={28} /> : <PlayIcon size={28} />}
            </button>
            <button class="skip" onClick={() => skip(SKIP_SECONDS)} aria-label="Tới 15 giây">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7" /><path d="M20 4v4h-4" /></svg>
              <span>15</span>
            </button>
            <TrackButton dir="next" id={p.id} route="player" />
          </div>

          <a class="lyrics-card" href={`${href('lyrics')}?id=${encodeURIComponent(p.id ?? '')}`}>
            <div class="lyrics-card-head">
              <span>Phụ đề</span>
              <span class="chip">Mở toàn màn hình</span>
            </div>
            {segs?.length ? (
              <div class="preview-lines">
                {previewWindow(segs.length, pos.segment).map((i) => {
                  const state = lineState(i, pos.segment);
                  return <LineText key={i} seg={segs[i]} state={state} word={state === 'current' ? pos.word : -1} />;
                })}
              </div>
            ) : (
              <div class="lyrics-card-body">Tập này chưa có phụ đề.</div>
            )}
          </a>
        </>
      )}
    </main>
  );
}
