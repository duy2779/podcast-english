import type { ComponentChildren } from 'preact';
import { href, type Route } from '../core/router';

export function BackButton({ to = 'library', label = 'Quay lại' }: { to?: Route; label?: string }) {
  return (
    <a class="icon-btn" href={href(to)} aria-label={label}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </a>
  );
}

export function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
  );
}

export function Placeholder({ children }: { children: ComponentChildren }) {
  return <div class="placeholder">{children}</div>;
}
