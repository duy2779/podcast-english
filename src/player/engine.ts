// One <audio> element for the whole app, so playback survives screen changes
// and the mini player can control it. Screens read state via usePlayer().
import { useEffect, useState } from 'preact/hooks';
import { SKIP_SECONDS, clampTime, resumeAt, skipTime } from '../core/playback';
import { getEpisode, savePosition } from '../storage/db';
import type { Transcript } from '../core/transcript';
import { type LoopRange, loopRestart, outsideLoop } from '../core/repeat';

export interface PlayerState {
  id: string | null;
  title: string;
  playing: boolean;
  time: number;
  duration: number;
  transcript: Transcript | null;
  /** Line being repeated (A-B loop), or null. */
  loop: LoopRange | null;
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
  loop: null,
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

/** Loads an episode (paused), at its saved position or from the start.
 *  Returns false when it no longer exists. */
export function load(id: string, opts: { fromStart?: boolean } = {}): Promise<boolean> {
  if (id === state.id) return loading ?? Promise.resolve(true);
  loading = (async () => {
    await savePositionNow();
    const ep = await getEpisode(id);
    if (!ep) return false;
    audio.pause();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(ep.audio);
    pendingSeek = opts.fromStart ? 0 : resumeAt(ep.position, ep.duration);
    set({
      id,
      title: ep.title,
      playing: false,
      time: pendingSeek,
      duration: ep.duration,
      transcript: ep.transcript,
      loop: null,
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
  set({ id: null, title: '', playing: false, time: 0, duration: 0, transcript: null, loop: null });
  stopLoopTimer();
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
  if (state.loop && outsideLoop(state.loop, target)) setLoop(null);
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

// --- repeat one line (A-B loop) ---
let loopTimer = 0;
/** Pause here once (for "play this sentence again"), or null. */
let stopAt: number | null = null;

function checkLoop() {
  if (pendingSeek !== null) return;
  if (stopAt !== null && audio.currentTime >= stopAt) {
    stopAt = null;
    audio.pause();
    return;
  }
  if (!state.loop) return;
  const back = loopRestart(state.loop, audio.currentTime);
  if (back !== null) audio.currentTime = back;
}

function stopLoopTimer() {
  clearInterval(loopTimer);
  loopTimer = 0;
}

// timeupdate fires only ~4×/s, which would let the next line start; poll faster while looping.
function syncLoopTimer() {
  if ((state.loop || stopAt !== null) && !audio.paused) {
    if (!loopTimer) loopTimer = window.setInterval(checkLoop, 50);
  } else stopLoopTimer();
}

/** Repeats a range (one line) until cleared. Jumps into it when playback is outside. */
export function setLoop(range: LoopRange | null) {
  set({ loop: range });
  const now = pendingSeek ?? audio.currentTime;
  if (range && (now < range.start || now >= range.end)) {
    if (pendingSeek !== null && audio.readyState < HTMLMediaElement.HAVE_METADATA) pendingSeek = range.start;
    else {
      pendingSeek = null;
      audio.currentTime = range.start;
    }
    set({ time: range.start });
  }
  syncLoopTimer();
}

/** Plays one range (a sentence) once, then pauses. Turns the loop off. */
export function playRange(range: LoopRange) {
  setLoop(null);
  seek(range.start);
  stopAt = range.end;
  play();
}

/** Plays one sentence of any episode (loads it first). Returns false when the episode is gone. */
export async function playSentence(id: string, range: LoopRange): Promise<boolean> {
  if (!(await load(id))) return false;
  playRange(range);
  return true;
}

// --- audio events ---
audio.addEventListener('loadedmetadata', () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) set({ duration: audio.duration });
  applyPendingSeek();
  updatePositionState();
});
audio.addEventListener('play', () => {
  set({ playing: true });
  syncLoopTimer();
});
audio.addEventListener('pause', () => {
  stopAt = null;
  set({ playing: false, time: audio.currentTime });
  syncLoopTimer();
  savePositionNow();
});
audio.addEventListener('timeupdate', () => {
  if (pendingSeek !== null) return;
  checkLoop();
  set({ time: audio.currentTime });
  if (!audio.paused && Date.now() - lastSaved >= SAVE_EVERY_MS) savePositionNow();
});
audio.addEventListener('ended', () => {
  if (state.loop) {
    // The last line of the file: its loop end can be past the end of the audio.
    audio.currentTime = state.loop.start;
    audio.play().catch(() => set({ playing: false }));
    return;
  }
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
