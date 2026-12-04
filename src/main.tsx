import '@fontsource-variable/inter';
import './styles.css';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { registerSW } from 'virtual:pwa-register';
import { parseRoute, type Route } from './core/router';
import { Library } from './screens/Library';
import { Player } from './screens/Player';
import { Lyrics } from './screens/Lyrics';
import { WordSheet } from './screens/WordSheet';
import { SavedWords } from './screens/SavedWords';

const SCREENS: Record<Route, () => preact.JSX.Element> = {
  library: Library,
  player: Player,
  lyrics: Lyrics,
  word: WordSheet,
  saved: SavedWords,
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
  return <Screen />;
}

registerSW({ immediate: true });
render(<App />, document.getElementById('app')!);
