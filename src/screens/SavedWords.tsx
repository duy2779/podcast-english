import { BackButton, Placeholder } from './ui';

export function SavedWords() {
  return (
    <main class="screen">
      <div class="topbar">
        <BackButton />
        <h1 class="title small">Từ đã lưu</h1>
        <span class="icon-btn" aria-hidden="true" />
      </div>
      <Placeholder>Danh sách từ đã lưu kèm câu ngữ cảnh (Phase 8).</Placeholder>
    </main>
  );
}
