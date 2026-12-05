import { useEffect, useRef, useState } from 'preact/hooks';
import { href } from '../core/router';
import { episodeBadge, formatDuration, progressLabel, progressRatio } from '../core/format';
import { countSavedWords, deleteEpisode, listEpisodes, requestPersistentStorage, type Episode } from '../storage/db';
import { importFiles, type ImportReport } from '../storage/library';
import { remainingLabel } from '../core/playback';
import { refreshCurrent, savePositionNow, toggle, unloadIfCurrent, usePlayer } from '../player/engine';
import { Chevron, PauseIcon, PlayIcon } from './ui';

export function Library() {
  const [episodes, setEpisodes] = useState<Episode[] | null>(null);
  const [saved, setSaved] = useState(0);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const reload = async () => {
    await savePositionNow();
    setEpisodes(await listEpisodes());
    setSaved(await countSavedWords());
  };

  useEffect(() => {
    reload();
    requestPersistentStorage();
  }, []);

  const onPick = async (e: Event) => {
    const el = e.currentTarget as HTMLInputElement;
    const files = [...(el.files ?? [])];
    el.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      setReport(await importFiles(files));
      await refreshCurrent();
      requestPersistentStorage();
    } catch (err) {
      setReport({ added: 0, updated: 0, ignored: [], errors: [`Lỗi khi lưu: ${(err as Error).message}`] });
    }
    await reload();
    setBusy(false);
  };

  const onDelete = async (ep: Episode) => {
    if (!confirm(`Xoá tập "${ep.title}" khỏi app?`)) return;
    unloadIfCurrent(ep.id);
    await deleteEpisode(ep.id);
    await reload();
  };

  return (
    <main class="screen">
      <div class="topbar">
        <h1 class="title">Thư viện</h1>
        <a class="icon-btn gear" href={href('settings')} aria-label="Cài đặt">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
        </a>
        <button
          class="icon-btn accent"
          aria-label="Import MP3 và phụ đề từ Files"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? <span class="spinner" aria-hidden="true" /> : <PlusIcon />}
        </button>
        {/* No `accept`: iOS greys out .srt/.vtt/.json when filtered by type. Unknown files are reported. */}
        <input ref={input} type="file" multiple hidden onChange={onPick} />
      </div>

      {busy && <p class="notice" role="status">Đang import…</p>}
      {report && <ImportNotice report={report} onClose={() => setReport(null)} />}

      <div class="library">
        <NowListening />
        <a class="row" href={href('saved')}>
          <span class="row-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
          </span>
          Từ đã lưu
          <span class="hint">{saved} từ</span>
          <Chevron />
        </a>

        {episodes && episodes.length === 0 && <EmptyGuide />}

        {episodes && episodes.length > 0 && (
          <section aria-labelledby="all-eps">
            <h2 id="all-eps" class="section-title">Tất cả tập</h2>
            <p class="section-hint">Vuốt sang trái để xoá một tập.</p>
            <ul class="episodes">
              {episodes.map((ep) => (
                <EpisodeRow key={ep.id} ep={ep} onDelete={() => onDelete(ep)} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

function EpisodeRow({ ep, onDelete }: { ep: Episode; onDelete: () => void }) {
  const ratio = progressRatio(ep.position, ep.duration);
  const label = progressLabel(ep.position, ep.duration);
  const started = ratio > 0 && ratio < 0.97;
  return (
    <li class="ep-swipe">
      <a class="ep" href={`${href('player')}?id=${encodeURIComponent(ep.id)}`}>
        <span class={`ep-badge${started ? ' active' : ''}`}>{episodeBadge(ep.title)}</span>
        <span class="ep-body">
          <span class="ep-title">{ep.title}</span>
          <span class="ep-meta">
            {formatDuration(ep.duration)}
            {ep.transcript ? ` · ${label}` : <span class="tag-warn">Chưa có phụ đề</span>}
          </span>
          {started && (
            <span class="bar" aria-hidden="true">
              <span style={{ width: `${Math.round(ratio * 100)}%` }} />
            </span>
          )}
        </span>
        {ratio >= 0.97 && (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Đã nghe xong"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        )}
      </a>
      <button class="ep-delete" onClick={onDelete} aria-label={`Xoá tập ${ep.title}`}>Xoá</button>
    </li>
  );
}

/** "Đang nghe dở" card for the loaded episode, until it is finished. */
function NowListening() {
  const p = usePlayer();
  if (!p.id || p.duration <= 0) return null;
  const ratio = progressRatio(p.time, p.duration);
  if (ratio <= 0 || ratio >= 0.97) return null;
  return (
    <div class="resume">
      <a class="resume-link" href={`${href('player')}?id=${encodeURIComponent(p.id)}`}>
        <span class="eyebrow blue">Đang nghe dở</span>
        <span class="resume-row">
          <span class="resume-badge" aria-hidden="true">{episodeBadge(p.title)}</span>
          <span class="resume-body">
            <span class="resume-title">{p.title}</span>
            <span class="resume-meta">
              {remainingLabel(p.time, p.duration)}
            </span>
          </span>
        </span>
        <span class="bar light" aria-hidden="true">
          <span style={{ width: `${Math.round(ratio * 100)}%` }} />
        </span>
      </a>
      <button class="resume-play" onClick={toggle} aria-label={p.playing ? 'Tạm dừng' : 'Nghe tiếp'}>
        {p.playing ? <PauseIcon /> : <PlayIcon />}
      </button>
    </div>
  );
}

function ImportNotice({ report, onClose }: { report: ImportReport; onClose: () => void }) {
  const parts = [];
  if (report.added) parts.push(`Đã thêm ${report.added} tập`);
  if (report.updated) parts.push(`cập nhật ${report.updated} tập`);
  const ok = parts.length ? parts.join(', ') + '.' : 'Không có tập nào được thêm.';
  return (
    <div class={`notice${report.errors.length ? ' warn' : ''}`} role="status">
      <div class="notice-head">
        <b>{ok}</b>
        <button class="notice-close" onClick={onClose} aria-label="Đóng thông báo">✕</button>
      </div>
      {report.errors.map((e) => (
        <div key={e}>{e}</div>
      ))}
      {report.ignored.length > 0 && <div>Bỏ qua (không phải MP3/JSON/SRT/VTT): {report.ignored.join(', ')}</div>}
    </div>
  );
}

function EmptyGuide() {
  return (
    <div class="empty">
      <h2 class="section-title">Chưa có tập nào</h2>
      <ol>
        <li>
          Trên máy tính, tạo phụ đề bằng script Whisper: <code>python tools/transcribe.py "D:\Podcasts" --compress</code>, rồi chép thư mục <code>iphone</code> sang app Files.
        </li>
        <li>
          Bấm nút <b>＋</b> ở góc trên, chọn <b>Chọn tệp</b>, chọn cùng lúc file MP3 và file phụ đề (.json, .srt hoặc .vtt) cùng tên.
        </li>
      </ol>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
  );
}
