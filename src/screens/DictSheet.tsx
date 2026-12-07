import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Segment } from '../core/transcript';
import { extendSelection, inSelection, phraseKey, type Selection } from '../core/phrase';
import { pickEnglishVoice } from '../core/speech';
import { getState, pause, play } from '../player/engine';
import type { SavedWord } from '../storage/db';
import { findSaved, removeSaved, saveWord, setNote } from '../storage/savedWords';
import { type Lookup, lookup } from '../storage/dictionary';
import { type ViLookup, lookupVi } from '../storage/viDict';

const LOOKUP_HINT = (
  <>
    Nhấn giữ vào từ ở trên → <b>Tra cứu</b> để dùng từ điển của iPhone.
  </>
);

/** Dictionary bottom sheet. Pauses the audio while open and resumes on close (Q2).
 *  Two tabs, English and Vietnamese meanings; always opens on English (Q10).
 *  Tapping words next to the chosen one in "Trong podcast" chooses a phrase (Phase 10). */
export function DictSheet({
  seg,
  wordIndex,
  wordCount = 1,
  episodeId,
  episodeTitle,
  segmentIndex,
  onClose,
}: {
  seg: Segment;
  wordIndex: number;
  /** Words in the phrase to open on (a saved phrase). */
  wordCount?: number;
  episodeId: string;
  episodeTitle: string;
  segmentIndex: number;
  onClose: () => void;
}) {
  const words = seg.words.map((w) => w.w);
  const [sel, setSel] = useState<Selection>({ start: wordIndex, count: wordCount });
  const word = phraseKey(words, sel.start, sel.count);
  const [note, setNoteText] = useState('');
  const latestNote = useRef('');
  /** Saves and note edits run one after another; closing waits for them. */
  const writes = useRef<Promise<void>>(Promise.resolve());
  const queue = (job: () => Promise<void>) => (writes.current = writes.current.then(job).catch((e) => console.error('sheet write failed', e)));
  const close = () => writes.current.then(onClose);
  const [result, setResult] = useState<Lookup | null>(null);
  const [vi, setVi] = useState<ViLookup | null>(null);
  const [tab, setTab] = useState<'en' | 'vi'>('en');
  const [saved, setSavedState] = useState<SavedWord | null>(null);
  const savedRef = useRef<SavedWord | null>(null);
  const setSaved = (x: SavedWord | null) => {
    savedRef.current = x;
    setSavedState(x);
  };
  const wasPlaying = useRef(getState().playing);
  const sheet = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useSwipeDown(sheet, scroller, close);

  useEffect(() => {
    window.speechSynthesis?.getVoices(); // voices load lazily; ask early so the first tap has them
    pause();
    sheet.current?.focus();
    return () => {
      if (wasPlaying.current) play();
    };
  }, []);

  useEffect(() => {
    let live = true;
    setResult(null);
    setVi(null);
    lookup(word).then((r) => live && setResult(r));
    lookupVi(word).then((r) => live && setVi(r));
    // queued, so it cannot finish after (and undo) a save made while it runs
    queue(async () => {
      const r = await findSaved(word);
      if (!live || !r) return;
      setSaved(r);
      if (!latestNote.current) {
        setNoteText(r.note ?? '');
        latestNote.current = r.note ?? '';
      }
    });
    return () => {
      live = false;
    };
  }, [word]);

  const entry = result?.kind === 'ok' ? result.entry : null;

  // English text-to-speech from the iPhone itself: works offline and for every word.
  // Called directly in the tap handler (iOS only speaks inside a user gesture).
  const speak = () => {
    if (!('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(entry?.word || word);
    u.lang = 'en-US';
    u.rate = 0.9;
    const voice = pickEnglishVoice(synth.getVoices());
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    }
    if (synth.speaking || synth.pending) synth.cancel();
    synth.speak(u);
  };

  // Reset right in the tap: effects run later and would wipe a meaning typed in between.
  const choose = (i: number) => {
    const next = extendSelection(sel, i, words.length);
    if (next.start === sel.start && next.count === sel.count) return;
    setSel(next);
    setSaved(null);
    setNoteText('');
    latestNote.current = '';
  };

  const record = (): Omit<SavedWord, 'id'> => {
    const text = latestNote.current.trim();
    return {
      word,
      episodeId,
      episodeTitle,
      segmentIndex,
      time: seg.start,
      end: seg.end,
      sentence: words.join(' '),
      words,
      wordIndex: sel.start,
      ...(sel.count > 1 && { wordCount: sel.count }),
      ...(text && { note: text }),
      ipa: entry?.phonetic || undefined,
      savedAt: Date.now(),
    };
  };

  const toggleSave = () =>
    queue(async () => {
      const x = savedRef.current;
      if (x) {
        await removeSaved(x.id!);
        setSaved(null);
      } else setSaved(await saveWord(record()));
    });

  // Writing a meaning saves the word or phrase; later edits update it.
  const onNote = (value: string) => {
    setNoteText(value);
    latestNote.current = value;
    queue(async () => {
      const text = latestNote.current;
      const x = savedRef.current;
      if (x) {
        if ((x.note ?? '') !== text.trim()) {
          await setNote(x.id!, text);
          savedRef.current = { ...x, note: text.trim() || undefined };
        }
      } else if (text.trim()) setSaved(await saveWord(record()));
    });
  };

  return (
    <div class="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-word" tabIndex={-1} ref={sheet}>
        <div class="sheet-grip" aria-hidden="true" />
        <div class="sheet-scroll" ref={scroller}>

        <div class="sheet-head">
          <div class="sheet-title">
            <h2 id="sheet-word" class="selectable">{entry?.word || word}</h2>
            {entry?.phonetic && <div class="sheet-ipa">{entry.phonetic}</div>}
          </div>
          <button class="round-btn accent" onClick={speak} aria-label="Nghe phát âm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></svg>
          </button>
          <button
            class={`round-btn${saved ? ' saved' : ''}`}
            onClick={toggleSave}
            aria-label={saved ? 'Bỏ lưu từ' : 'Lưu từ'}
            aria-pressed={!!saved}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
          </button>
        </div>

        <div class="in-podcast">
          <div class="in-podcast-label">Trong podcast</div>
          <p class="phrase-pick">
            {words.map((w, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <button
                  class={inSelection(sel, i) ? 'pw on' : 'pw'}
                  aria-pressed={inSelection(sel, i)}
                  onClick={() => choose(i)}
                >
                  {w}
                </button>
              </Fragment>
            ))}
          </p>
          <div class="in-podcast-hint">Chạm từ ngay trước hoặc sau để chọn cả cụm.</div>
        </div>

        <label class="own-note">
          <span class="in-podcast-label">Nghĩa của bạn</span>
          <textarea
            rows={2}
            value={note}
            placeholder="Tự ghi nghĩa (gõ vào là tự lưu)"
            onInput={(e) => onNote(e.currentTarget.value)}
          />
        </label>

        <div class="dict-tabs" role="tablist" aria-label="Ngôn ngữ của nghĩa">
          {(
            [
              ['en', 'Tiếng Anh'],
              ['vi', 'Tiếng Việt'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls="dict-panel"
              class={tab === id ? 'on' : ''}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'vi' ? (
          <ViPanel word={word} vi={vi} />
        ) : (
        <div class="sheet-body" id="dict-panel" role="tabpanel" aria-labelledby="tab-en" aria-live="polite">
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
        )}

        </div>

        <div class="sheet-foot">
          <div class="sheet-hint">
            Offline? Nhấn giữ một từ → <b>Tra cứu</b>
          </div>
          <button class="done-btn" onClick={close}>
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}

/** Drag the sheet down to close it (from the grip, or anywhere while the content is at its top). */
function useSwipeDown(
  sheet: { current: HTMLDivElement | null },
  scroller: { current: HTMLDivElement | null },
  onClose: () => void,
) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let startY: number | null = null;
    let dy = 0;
    const onStart = (e: TouchEvent) => {
      const onGrip = (e.target as Element | null)?.closest?.('.sheet-grip');
      const atTop = (scroller.current?.scrollTop ?? 0) <= 0;
      startY = (onGrip || atTop) && e.touches.length === 1 ? e.touches[0].clientY : null;
      dy = 0;
    };
    const onMove = (e: TouchEvent) => {
      if (startY === null) return;
      dy = e.touches[0].clientY - startY;
      if (dy <= 0) {
        // scrolling the content up: let it scroll, stop tracking
        if (dy < -8) startY = null;
        el.style.transform = '';
        return;
      }
      e.preventDefault();
      el.style.transition = 'none';
      el.style.transform = `translateY(${dy}px)`;
    };
    const onEnd = () => {
      if (startY === null) return;
      startY = null;
      el.style.transition = 'transform 0.2s ease-out';
      if (dy > Math.min(120, el.offsetHeight / 4)) {
        el.style.transform = 'translateY(100%)';
        setTimeout(() => close.current(), 180);
      } else el.style.transform = '';
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    document.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
}

function ViPanel({ word, vi }: { word: string; vi: ViLookup | null }) {
  const entry = vi?.kind === 'ok' ? vi.entry : null;
  return (
    <div class="sheet-body" id="dict-panel" role="tabpanel" aria-labelledby="tab-vi" aria-live="polite">
      {!vi && <p class="sheet-msg">Đang tra…</p>}
      {vi?.kind === 'notfound' && (
        <p class="sheet-msg">
          Từ điển Anh–Việt chưa có từ “{word}”. {LOOKUP_HINT}
        </p>
      )}
      {vi?.kind === 'offline' && (
        <p class="sheet-msg">
          Chưa tải xong từ điển tiếng Việt. Mở app khi có mạng một lần để tải về. {LOOKUP_HINT}
        </p>
      )}
      {entry && entry.word !== word && (
        <p class="sheet-msg">
          Dạng gốc: <b>{entry.word}</b>
        </p>
      )}
      {entry?.senses.map(([pos, meanings]) => (
        <section class="meaning" key={pos}>
          {pos && <span class="pos">{pos}</span>}
          <ol>
            {meanings.map((m, i) => (
              <li key={i}>
                <div class="def selectable">{m}</div>
              </li>
            ))}
          </ol>
        </section>
      ))}
      {entry && <p class="vi-source">Nguồn: Wiktionary tiếng Việt (CC BY-SA)</p>}
    </div>
  );
}
