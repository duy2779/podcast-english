import { BackButton, Placeholder } from './ui';

export function Lyrics() {
  return (
    <main class="screen lyrics">
      <div class="topbar">
        <BackButton />
        <h1 class="title small">Phụ đề</h1>
        <span class="icon-btn" aria-hidden="true" />
      </div>
      <Placeholder>Phụ đề đồng bộ, tô sáng dòng và từ (Phase 6).</Placeholder>
    </main>
  );
}
