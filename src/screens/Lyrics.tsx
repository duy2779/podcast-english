import { useEffect, useRef, useState } from 'preact/hooks';
import { href, routeParam } from '../core/router';
import { episodeBadge, formatDuration } from '../core/format';
import { SKIP_SECONDS } from '../core/playback';
import { load, play, seek, setLoop, skip, toggle, usePlayer } from '../player/engine';
import { FONT, loopRange, parseFontSize, stepFontSize } from '../core/repeat';
import { usePosition } from '../player/usePosition';
import { LineText, lineState } from './TranscriptLine';
import { PauseIcon, PlayIcon } from './ui';
import { DictSheet } from './DictSheet';
import { TrackButton } from './TrackButtons';
import { normalizeWord } from '../core/words';

const SIZE_KEY = 'pe.lyricSize';

export function Lyrics() {
  const p = usePlayer();
  const wanted = routeParam(location.hash, 'id');
  const [missing, setMissing] = useState(false);
  const segs = p.transcript?.segments;
  const pos = usePosition(segs);
  const list = useRef<HTMLOListElement>(null);
  const [follow, setFollow] = useState(true);
  const [size, setSize] = useState(() => parseFontSize(localStorage.getItem(SIZE_KEY)));
  const [sizeOpen, setSizeOpen] = useState(false);
  const [lookup, setLookup] = useState<{ seg: number; word: number } | null>(null);

  const changeSize = (dir: 1 | -1) => {
    const next = stepFontSize(size, dir);
    setSize(next);
    localStorage.setItem(SIZE_KEY, String(next));
  };

  useEffect(() => {
    if (wanted) load(wanted).then((ok) => setMissing(!ok));
  }, [wanted]);

  // Keep the current line about 1/3 down the screen.
  const first = useRef(true);
  useEffect(() => {
    if (!follow || pos.segment < 0 || !list.current) return;
    const el = list.current.children[pos.segment] as HTMLElement | undefined;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY - innerHeight / 3;
    scrollTo({ top: Math.max(0, top), behavior: first.current ? 'auto' : 'smooth' });
    first.current = false;
  }, [pos.segment, follow, !!segs]);

  // A finger or wheel scroll pauses auto-scroll (our own scrollTo fires neither event).
  useEffect(() => {
    // Scrolling inside the dictionary sheet is not a transcript scroll.
    const stop = (e: Event) => {
      if (!(e.target as Element | null)?.closest?.('.sheet')) setFollow(false);
    };
    addEventListener('touchmove', stop, { passive: true });
    addEventListener('wheel', stop, { passive: true });
    return () => {
      removeEventListener('touchmove', stop);
      removeEventListener('wheel', stop);
    };
  }, []);

  const jump = (i: number) => {
    // While repeating, tapping another line repeats that line instead.
    if (p.loop && segs) setLoop(loopRange(segs[i]));
    else seek(segs![i].start);
    setFollow(true);
    if (!p.playing) play();
  };

  const toggleRepeat = () => {
    if (p.loop) return setLoop(null);
    if (!segs?.length) return;
    setLoop(loopRange(segs[Math.max(0, pos.segment)]));
    setFollow(true);
    if (!p.playing) play();
  };

  const ready = !missing && !!p.id && (!wanted || p.id === wanted);
  const playerHref = `${href('player')}?id=${encodeURIComponent(p.id ?? wanted ?? '')}`;
  const pct = p.duration > 0 ? Math.min(100, (p.time / p.duration) * 100) : 0;

  return (
    <main class="screen lyrics">
      <div class="lyrics-top">
        <a class="icon-btn" href={playerHref} aria-label="Đóng phụ đề">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
        </a>
        <div class="lyrics-heading">
          <h1>{ready ? p.title : 'Phụ đề'}</h1>
          {ready && <div>Tập {episodeBadge(p.title)}</div>}
        </div>
        <button
          class="icon-btn size-btn"
          onClick={() => setSizeOpen(!sizeOpen)}
          aria-label="Cỡ chữ"
          aria-expanded={sizeOpen}
        >
          Aa
        </button>
      </div>

      {sizeOpen && (
        <div class="size-panel" role="group" aria-label="Cỡ chữ phụ đề">
          <button onClick={() => changeSize(-1)} disabled={size <= FONT.min} aria-label="Chữ nhỏ hơn">
            <span style={{ fontSize: '15px' }}>A</span>−
          </button>
          <span class="size-value" aria-live="polite">{size}</span>
          <button onClick={() => changeSize(1)} disabled={size >= FONT.max} aria-label="Chữ to hơn">
            <span style={{ fontSize: '21px' }}>A</span>+
          </button>
        </div>
      )}

      {missing && <p class="lyrics-empty">Không tìm thấy tập này.</p>}
      {ready && !segs?.length && (
        <p class="lyrics-empty">Tập này chưa có phụ đề. Ở Thư viện, import file .json (hoặc .srt, .vtt) cùng tên với file MP3.</p>
      )}

      {ready && !!segs?.length && (
        <ol class="lines" ref={list} style={{ '--lyric-size': `${size}px` }}>
          {segs.map((seg, i) => {
            const state = lineState(i, pos.segment);
            // Q9: tap another line to play it; tap a word in the current line to look it up.
            return (
              <li key={i}>
                {state === 'current' ? (
                  <div class="line" aria-current="true">
                    <LineText
                      seg={seg}
                      state={state}
                      word={pos.word}
                      onWord={(w) => normalizeWord(seg.words[w].w) && setLookup({ seg: i, word: w })}
                    />
                  </div>
                ) : (
                  <button class="line" onClick={() => jump(i)}>
                    <LineText seg={seg} state={state} word={-1} />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {ready && (
        <div class="lyrics-dock">
          {!follow && !!segs?.length && (
            <button class="follow-btn" onClick={() => setFollow(true)}>
              ↓ Về đoạn đang phát
            </button>
          )}
          <div class="dock-bar" aria-hidden="true">
            <span style={{ width: `${pct}%` }} />
          </div>
          <div class="seek-times">
            <span>{formatDuration(p.time)}</span>
            <span>-{formatDuration(Math.max(0, p.duration - p.time))}</span>
          </div>
          <div class="controls dock-controls">
            <TrackButton dir="prev" id={p.id} route="lyrics" size={22} />
            <button class="skip" onClick={() => skip(-SKIP_SECONDS)} aria-label="Lùi 15 giây">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /></svg>
              <span>15</span>
            </button>
            <button class="play-mid" onClick={toggle} aria-label={p.playing ? 'Tạm dừng' : 'Phát'}>
              {p.playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
            </button>
            <button class="skip" onClick={() => skip(SKIP_SECONDS)} aria-label="Tới 15 giây">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7" /><path d="M20 4v4h-4" /></svg>
              <span>15</span>
            </button>
            <TrackButton dir="next" id={p.id} route="lyrics" size={22} />
            <button
              class={`repeat-btn${p.loop ? ' on' : ''}`}
              onClick={toggleRepeat}
              disabled={!segs?.length}
              aria-label="Lặp lại câu hiện tại"
              aria-pressed={!!p.loop}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12" /><path d="M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></svg>
            </button>
          </div>
        </div>
      )}
      {lookup && p.id && segs?.[lookup.seg] && (
        <DictSheet
          seg={segs[lookup.seg]}
          wordIndex={lookup.word}
          episodeId={p.id}
          episodeTitle={p.title}
          segmentIndex={lookup.seg}
          onClose={() => setLookup(null)}
        />
      )}
    </main>
  );
}
