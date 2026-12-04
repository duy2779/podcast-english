import { href } from '../core/router';
import { Chevron, Placeholder } from './ui';

export function Library() {
  return (
    <main class="screen">
      <div class="topbar">
        <h1 class="title">Thư viện</h1>
        <button class="icon-btn accent" aria-label="Import MP3 và phụ đề từ Files" disabled>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </div>
      <nav class="list" aria-label="Màn hình">
        <a class="row" href={href('player')}>Trình phát<span class="hint">Phase 5</span><Chevron /></a>
        <a class="row" href={href('lyrics')}>Phụ đề<span class="hint">Phase 6</span><Chevron /></a>
        <a class="row" href={href('word')}>Từ điển<span class="hint">Phase 7</span><Chevron /></a>
        <a class="row" href={href('saved')}>Từ đã lưu<span class="hint">Phase 8</span><Chevron /></a>
      </nav>
      <Placeholder>Danh sách tập và nút <b>＋ Import</b> sẽ có ở Phase 4.</Placeholder>
    </main>
  );
}
