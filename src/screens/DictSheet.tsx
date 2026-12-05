import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Segment } from '../core/transcript';
import { normalizeWord } from '../core/words';
import { formatDuration } from '../core/format';
import { loopRange } from '../core/repeat';
import { pickEnglishVoice } from '../core/speech';
import { getState, pause, play, playSentence } from '../player/engine';
import type { SavedWord } from '../storage/db';
import { findSaved, removeSaved, saveWord } from '../storage/savedWords';
import { type Lookup, lookup } from '../storage/dictionary';
import { type ViLookup, lookupVi } from '../storage/viDict';

const LOOKUP_HINT = (
  <>
    Nhấn giữ vào từ ở trên → <b>Tra cứu</b> để dùng từ điển của iPhone.
  </>
);

/** Dictionary bottom sheet. Pauses the audio while open and resumes on close (Q2).
 *  Two tabs, English and Vietnamese meanings; always opens on English (Q10). */
export function DictSheet({
  seg,
  wordIndex,
  episodeId,
  episodeTitle,
  segmentIndex,
  onClose,
}: {
  seg: Segment;
  wordIndex: number;
  episodeId: string;
  episodeTitle: string;
  segmentIndex: number;
  onClose: () => void;
}) {
  const word = normalizeWord(seg.words[wordIndex].w);
  const [result, setResult] = useState<Lookup | null>(null);
  const [vi, setVi] = useState<ViLookup | null>(null);
  const [tab, setTab] = useState<'en' | 'vi'>('en');
  const [saved, setSaved] = useState<SavedWord | null>(null);
  const [gone, setGone] = useState(false);
  const wasPlaying = useRef(getState().playing);
  const sheet = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useSwipeDown(sheet, scroller, onClose);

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
    findSaved(word).then((r) => live && setSaved(r ?? null)).catch(() => {});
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

  const replay = () => {
    wasPlaying.current = false; // closing after a replay should not start playing again
    playSentence(episodeId, loopRange(seg)).then((ok) => setGone(!ok));
  };

  const toggleSave = async () => {
    if (saved) {
      await removeSaved(saved.id!);
      setSaved(null);
      return;
    }
    setSaved(
      await saveWord({
        word,
        episodeId,
        episodeTitle,
        segmentIndex,
        time: seg.start,
        end: seg.end,
        sentence: seg.words.map((w) => w.w).join(' '),
        words: seg.words.map((w) => w.w),
        wordIndex,
        ipa: entry?.phonetic || undefined,
        savedAt: Date.now(),
      }),
    );
  };

  return (
    <div class="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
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
          {gone && <p class="sheet-msg">Tập này đã bị xoá khỏi thư viện, không nghe lại được.</p>}
        </div>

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
          <button class="done-btn" onClick={onClose}>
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
      const atTop = (scroller.current?.scrollTop ?? 0) <= 0;
      startY = atTop && e.touches.length === 1 ? e.touches[0].clientY : null;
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
