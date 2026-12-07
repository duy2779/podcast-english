import { Fragment } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { href } from '../core/router';
import { filterSaved, savedSegment, sourceLabel } from '../core/savedWords';
import type { SavedWord } from '../storage/db';
import { listSaved, removeSaved } from '../storage/savedWords';
import { DictSheet } from './DictSheet';

export function SavedWords() {
  const [list, setList] = useState<SavedWord[] | null>(null);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState<SavedWord | null>(null);

  const reload = () => listSaved().then(setList).catch(() => setList([]));
  useEffect(() => {
    reload();
  }, []);

  const shown = list ? filterSaved(list, query) : [];

  const remove = async (x: SavedWord) => {
    await removeSaved(x.id!);
    reload();
  };

  return (
    <main class="screen saved">
      <div class="topbar">
        <a class="back-link" href={href('library')}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          Thư viện
        </a>
        {!!list?.length && (
          <button class="text-btn" onClick={() => setEditing(!editing)} aria-pressed={editing}>
            {editing ? 'Xong' : 'Sửa'}
          </button>
        )}
      </div>

      <div class="saved-head">
        <h1 class="title">Từ đã lưu</h1>
        {list && <span class="saved-count">{list.length} từ</span>}
      </div>

      {!!list?.length && (
        <label class="search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <span class="sr-only">Tìm từ đã lưu</span>
          <input
            type="search"
            placeholder="Tìm từ"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
          />
        </label>
      )}

      {list?.length === 0 && (
        <div class="empty">
          Chưa lưu từ nào. Trong màn <b>Phụ đề</b>, chạm vào một từ trong dòng đang phát, rồi bấm nút{' '}
          <b>Lưu</b> (hình dấu trang) trong từ điển.
        </div>
      )}
      {!!list?.length && shown.length === 0 && <p class="saved-none">Không tìm thấy “{query.trim()}”.</p>}

      <ul class="saved-list">
        {shown.map((x) => (
          <li key={x.id} class="saved-item">
            <button class="saved-main" onClick={() => setOpen(x)} disabled={editing}>
              <span class="saved-word">
                <b>{x.word}</b>
                {(x.wordCount ?? 1) > 1 && <span class="saved-tag">Cụm</span>}
                {x.ipa && <span class="saved-ipa">{x.ipa}</span>}
              </span>
              {x.note && <span class="saved-note">{x.note}</span>}
              <span class="saved-sentence">
                “
                {x.words.map((w, i) => (
                  <Fragment key={i}>
                    {i > 0 && ' '}
                    {i >= x.wordIndex && i < x.wordIndex + (x.wordCount ?? 1) ? <mark>{w}</mark> : w}
                  </Fragment>
                ))}
                ”
              </span>
              <span class="saved-source">{sourceLabel(x)}</span>
            </button>
            {editing && (
              <button class="round-btn small danger" onClick={() => remove(x)} aria-label={`Xoá ${x.word}`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></svg>
              </button>
            )}
          </li>
        ))}
      </ul>

      {open && (
        <DictSheet
          seg={savedSegment(open)}
          wordIndex={open.wordIndex}
          wordCount={open.wordCount}
          episodeId={open.episodeId}
          episodeTitle={open.episodeTitle}
          segmentIndex={open.segmentIndex}
          onClose={() => {
            setOpen(null);
            reload();
          }}
        />
      )}
    </main>
  );
}
