import { BackButton, Placeholder } from './ui';

export function WordSheet() {
  return (
    <main class="screen">
      <div class="topbar">
        <BackButton />
        <h1 class="title small">Từ điển</h1>
        <span class="icon-btn" aria-hidden="true" />
      </div>
      <Placeholder>Nghĩa, phiên âm, phát âm, câu gốc (Phase 7).</Placeholder>
    </main>
  );
}
