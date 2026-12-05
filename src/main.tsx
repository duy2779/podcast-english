import '@fontsource-variable/inter';
import './styles.css';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { registerSW } from 'virtual:pwa-register';
import { parseRoute, type Route } from './core/router';
import { Library } from './screens/Library';
import { Player } from './screens/Player';
import { Lyrics } from './screens/Lyrics';
import { SavedWords } from './screens/SavedWords';
import { Settings } from './screens/Settings';
import { MiniPlayer } from './screens/MiniPlayer';
import { restoreLast, usePlayer } from './player/engine';

const SCREENS: Record<Route, () => preact.JSX.Element> = {
  library: Library,
  player: Player,
  lyrics: Lyrics,
  saved: SavedWords,
  settings: Settings,
};

function App() {
  const [route, setRoute] = useState<Route>(parseRoute(location.hash));
  useEffect(() => {
    const onHash = () => {
      setRoute(parseRoute(location.hash));
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  const Screen = SCREENS[route];
  const { id } = usePlayer();
  const showMini = !!id && route !== 'player' && route !== 'lyrics';
  useEffect(() => {
    document.body.classList.toggle('with-mini', showMini);
  }, [showMini]);
  return (
    <>
      <Screen />
      {showMini && <MiniPlayer />}
    </>
  );
}

// App-like feel: block pinch zoom (iOS ignores user-scalable=no in some modes).
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false },
);

registerSW({ immediate: true });
restoreLast();
render(<App />, document.getElementById('app')!);
