// One <audio> element for the whole app, so playback survives screen changes
// and the mini player can control it. Screens read state via usePlayer().
import { useEffect, useState } from 'preact/hooks';
import { SKIP_SECONDS, clampTime, resumeAt, skipTime } from '../core/playback';
import { getEpisode, savePosition } from '../storage/db';
import type { Transcript } from '../core/transcript';

export interface PlayerState {
  id: string | null;
  title: string;
  playing: boolean;
  time: number;
  duration: number;
  transcript: Transcript | null;
}

const LAST_KEY = 'pe.lastEpisode';
const SAVE_EVERY_MS = 5000;

const audio = new Audio();
audio.preload = 'auto';
localStorage.removeItem('pe.rate'); // speed control was removed; drop the old setting

let state: PlayerState = {
  id: null,
  title: '',
  playing: false,
  time: 0,
  duration: 0,
  transcript: null,
};
const listeners = new Set<() => void>();
let objectUrl: string | null = null;
let pendingSeek: number | null = null;
let lastSaved = 0;
let loading: Promise<boolean> | null = null;

function set(patch: Partial<PlayerState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function getState(): PlayerState {
  return state;
}

/** Saves the listening position now. */
export async function savePositionNow(): Promise<void> {
  if (!state.id || pendingSeek !== null) return;
  lastSaved = Date.now();
  await savePosition(state.id, audio.currentTime).catch(() => {});
}

/** Loads an episode (paused). Returns false when it no longer exists. */
export function load(id: string): Promise<boolean> {
  if (id === state.id) return loading ?? Promise.resolve(true);
  loading = (async () => {
    await savePositionNow();
    const ep = await getEpisode(id);
    if (!ep) return false;
    audio.pause();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(ep.audio);
    pendingSeek = resumeAt(ep.position, ep.duration);
    set({
      id,
      title: ep.title,
      playing: false,
      time: pendingSeek,
      duration: ep.duration,
      transcript: ep.transcript,
    });
    audio.src = objectUrl;
    audio.load();
    localStorage.setItem(LAST_KEY, id);
    updateMediaSession();
    return true;
  })();
  return loading;
}

/** Picks up a transcript imported for the episode that is already loaded. */
export async function refreshCurrent(): Promise<void> {
  if (!state.id) return;
  const ep = await getEpisode(state.id);
  if (ep && ep.id === state.id) set({ title: ep.title, transcript: ep.transcript });
}

/** Reopens the last episode (paused) after the app starts. */
export async function restoreLast(): Promise<void> {
  const id = localStorage.getItem(LAST_KEY);
  if (id && !state.id && !(await load(id))) localStorage.removeItem(LAST_KEY);
}

/** Forgets the episode if it was deleted from the library. */
export function unloadIfCurrent(id: string) {
  if (state.id !== id) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
  localStorage.removeItem(LAST_KEY);
  set({ id: null, title: '', playing: false, time: 0, duration: 0, transcript: null });
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
}

function applyPendingSeek() {
  if (pendingSeek === null || audio.readyState < HTMLMediaElement.HAVE_METADATA) return;
  audio.currentTime = pendingSeek;
  pendingSeek = null;
}

/** Exact playback time, for per-frame highlighting (state.time only updates ~4×/s). */
export function currentTime(): number {
  return pendingSeek ?? audio.currentTime;
}

export function play() {
  if (!state.id) return;
  applyPendingSeek();
  audio.play().catch(() => set({ playing: false }));
}

export function pause() {
  audio.pause();
}

export function toggle() {
  if (audio.paused) play();
  else pause();
}

export function seek(t: number) {
  const target = clampTime(t, state.duration || audio.duration);
  if (pendingSeek !== null && audio.readyState < HTMLMediaElement.HAVE_METADATA) pendingSeek = target;
  else {
    pendingSeek = null;
    audio.currentTime = target;
  }
  set({ time: target });
  updatePositionState();
}

export function skip(delta: number) {
  seek(skipTime(pendingSeek ?? audio.currentTime, delta, state.duration || audio.duration));
}

// --- audio events ---
audio.addEventListener('loadedmetadata', () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) set({ duration: audio.duration });
  applyPendingSeek();
  updatePositionState();
});
audio.addEventListener('play', () => set({ playing: true }));
audio.addEventListener('pause', () => {
  set({ playing: false, time: audio.currentTime });
  savePositionNow();
});
audio.addEventListener('timeupdate', () => {
  if (pendingSeek !== null) return;
  set({ time: audio.currentTime });
  if (!audio.paused && Date.now() - lastSaved >= SAVE_EVERY_MS) savePositionNow();
});
audio.addEventListener('ended', () => {
  set({ playing: false, time: audio.duration });
  savePositionNow();
});

// Save when the app goes to the background or closes.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') savePositionNow();
});
addEventListener('pagehide', () => {
  savePositionNow();
});

// --- Media Session: lock screen and Control Center ---
function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: state.title,
    artist: 'Podcast English',
    artwork: [
      { src: new URL('icon-192.png', document.baseURI).href, sizes: '192x192', type: 'image/png' },
      { src: new URL('icon-512.png', document.baseURI).href, sizes: '512x512', type: 'image/png' },
    ],
  });
}

function updatePositionState() {
  const ms = navigator.mediaSession;
  const duration = audio.duration;
  if (!ms?.setPositionState || !Number.isFinite(duration) || duration <= 0) return;
  try {
    ms.setPositionState({ duration, playbackRate: 1, position: Math.min(audio.currentTime, duration) });
  } catch {
    /* ignore invalid state while loading */
  }
}

if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
    ['play', () => play()],
    ['pause', () => pause()],
    ['seekbackward', (d) => skip(-(d.seekOffset || SKIP_SECONDS))],
    ['seekforward', (d) => skip(d.seekOffset || SKIP_SECONDS)],
    ['seekto', (d) => d.seekTime !== undefined && seek(d.seekTime)],
  ];
  // No previoustrack/nexttrack: with them iOS shows track buttons instead of the ±15s ones.
  for (const [action, handler] of handlers) {
    try {
      ms.setActionHandler(action, handler);
    } catch {
      /* action not supported */
    }
  }
  audio.addEventListener('play', () => {
    ms.playbackState = 'playing';
    updatePositionState();
  });
  audio.addEventListener('pause', () => {
    ms.playbackState = 'paused';
    updatePositionState();
  });
  audio.addEventListener('seeked', updatePositionState);
}

/** Re-renders the component whenever the player state changes. */
export function usePlayer(): PlayerState {
  const [s, setS] = useState(state);
  useEffect(() => {
    const l = () => setS(state);
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return s;
}
