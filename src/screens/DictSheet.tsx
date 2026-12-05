import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Segment } from '../core/transcript';
import { normalizeWord } from '../core/words';
import { formatDuration } from '../core/format';
import { loopRange } from '../core/repeat';
import { getState, pause, play, playRange } from '../player/engine';
import { type Lookup, lookup } from '../storage/dictionary';

/** Dictionary bottom sheet. Pauses the audio while open and resumes on close (Q2). */
export function DictSheet({ seg, wordIndex, onClose }: { seg: Segment; wordIndex: number; onClose: () => void }) {
  const word = normalizeWord(seg.words[wordIndex].w);
  const [result, setResult] = useState<Lookup | null>(null);
  const wasPlaying = useRef(getState().playing);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    pause();
    sheet.current?.focus();
    return () => {
      if (wasPlaying.current) play();
    };
  }, []);

  useEffect(() => {
    let live = true;
    setResult(null);
    lookup(word).then((r) => live && setResult(r));
    return () => {
      live = false;
    };
  }, [word]);

  const entry = result?.kind === 'ok' ? result.entry : null;

  const speak = () => {
    const say = () => {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(entry?.word || word);
      u.lang = 'en-US';
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    };
    if (entry?.audio) new Audio(entry.audio).play().catch(say);
    else say();
  };

  const replay = () => {
    wasPlaying.current = false; // closing after a replay should not start playing again
    playRange(loopRange(seg));
  };

  return (
    <div class="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-word" tabIndex={-1} ref={sheet}>
        <div class="sheet-grip" aria-hidden="true" />

        <div class="sheet-head">
          <div class="sheet-title">
            <h2 id="sheet-word" class="selectable">{entry?.word || word}</h2>
            {entry?.phonetic && <div class="sheet-ipa">{entry.phonetic}</div>}
          </div>
          <button class="round-btn accent" onClick={speak} aria-label="Nghe phát âm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></svg>
          </button>
        </div>

        <div class="in-podcast">
          <div class="in-podcast-label">Trong podcast</div>
          <p class="selectable">
            {seg.words.map((w, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                {i === wordIndex ? <strong>{w.w}</strong> : w.w}
              </Fragment>
            ))}
          </p>
          <button class="replay-btn" onClick={replay}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>
            Nghe lại câu · {formatDuration(seg.start)}
          </button>
        </div>

        <div class="sheet-body" aria-live="polite">
          {!result && <p class="sheet-msg">Đang tra…</p>}
          {result?.kind === 'notfound' && (
            <p class="sheet-msg">
              Từ điển không có từ “{word}”. Nhấn giữ vào từ ở trên → <b>Tra cứu</b> để dùng từ điển của iPhone.
            </p>
          )}
          {result?.kind === 'offline' && (
            <p class="sheet-msg">
              Không có mạng, và từ này chưa được tra lần nào. Nhấn giữ vào từ ở trên → <b>Tra cứu</b> để dùng từ điển của iPhone.
            </p>
          )}
          {entry?.meanings.map((m) => (
            <section class="meaning" key={m.partOfSpeech}>
              {m.partOfSpeech && <span class="pos">{m.partOfSpeech}</span>}
              <ol>
                {m.definitions.map((d, i) => (
                  <li key={i}>
                    <div class="def">{d.definition}</div>
                    {d.example && <div class="example">“{d.example}”</div>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {!!entry?.synonyms.length && (
            <div class="synonyms">
              Đồng nghĩa: <span>{entry.synonyms.join(', ')}</span>
            </div>
          )}
        </div>

        <div class="sheet-foot">
          <div class="sheet-hint">
            Offline? Nhấn giữ một từ → <b>Tra cứu</b>
          </div>
          <button class="done-btn" onClick={onClose}>
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
