import { BackButton, Placeholder } from './ui';

export function Player() {
  return (
    <main class="screen">
      <div class="topbar">
        <BackButton />
        <h1 class="title small">Trình phát</h1>
        <span class="icon-btn" aria-hidden="true" />
      </div>
      <Placeholder>Thanh tua, play/pause, ±15 giây, tốc độ (Phase 5).</Placeholder>
    </main>
  );
}
