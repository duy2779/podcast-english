// Playwright's WebKit on Windows has no media decoders (play() fails with NotSupportedError).
// This init script replaces <audio> playback with a clock that advances in real time,
// so the app's own sync, scroll and repeat logic still runs as on an iPhone.
export function fakeAudio(duration: number) {
  type Fake = { t: number; paused: boolean; ready: number; since: number; timer: number };
  const st = new WeakMap<HTMLMediaElement, Fake>();
  const P = HTMLMediaElement.prototype;
  const get = (el: HTMLMediaElement) => {
    let s = st.get(el);
    if (!s) st.set(el, (s = { t: 0, paused: true, ready: 0, since: 0, timer: 0 }));
    return s;
  };
  const now = (s: Fake) => (s.paused ? s.t : Math.min(duration, s.t + (performance.now() - s.since) / 1000));
  const fire = (el: HTMLMediaElement, type: string) => el.dispatchEvent(new Event(type));
  const def = (name: string, d: PropertyDescriptor) => Object.defineProperty(P, name, { configurable: true, ...d });

  def('duration', { get() { return get(this).ready ? duration : NaN; } });
  def('readyState', { get() { return get(this).ready; } });
  def('paused', { get() { return get(this).paused; } });
  def('currentTime', {
    get() { return now(get(this)); },
    set(v: number) {
      const s = get(this);
      s.t = Math.max(0, Math.min(duration, v));
      s.since = performance.now();
      fire(this, 'seeked');
      fire(this, 'timeupdate');
    },
  });
  P.load = function () {
    const s = get(this);
    s.ready = 0;
    if (!this.getAttribute('src')) return;
    setTimeout(() => {
      s.ready = 4;
      fire(this, 'loadedmetadata');
      fire(this, 'canplay');
    }, 10);
  };
  P.play = async function () {
    const s = get(this);
    if (!s.paused) return;
    s.since = performance.now();
    s.paused = false;
    fire(this, 'play');
    fire(this, 'playing');
    s.timer = window.setInterval(() => {
      if (now(s) >= duration) {
        s.t = duration;
        s.paused = true;
        clearInterval(s.timer);
        fire(this, 'timeupdate');
        fire(this, 'pause');
        fire(this, 'ended');
      } else fire(this, 'timeupdate');
    }, 250);
  };
  P.pause = function () {
    const s = get(this);
    if (s.paused) return;
    s.t = now(s);
    s.paused = true;
    clearInterval(s.timer);
    fire(this, 'pause');
  };
}
