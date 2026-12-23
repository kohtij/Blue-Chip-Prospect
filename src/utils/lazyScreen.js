// SCREENS THAT LOAD WHEN THEY'RE NEEDED.
//
// The first download is the start screen, the player card and the engine
// behind them. Every other screen and every minigame is a small file of its
// own, fetched in the background once the start screen is up (preloadScreens),
// so by the time a career reaches one it's already there.
import { createElement, useEffect, useState } from 'react';

const loaders = [];

// An update replaces the game's files, so a page opened before it can ask for
// a screen's file that has gone. Loading the page again picks up the new
// version, and Continue carries the career on from its save. Once a minute at
// most, so a file that's really missing can't reload the page forever.
const reloadOnce = () => {
  try {
    const last = Number(sessionStorage.getItem('bcp-reloaded') || 0);
    if (Date.now() - last < 60000) return;
    sessionStorage.setItem('bcp-reloaded', String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
};

export function lazyScreen(load) {
  let loaded = null;
  let pending = null;
  const preload = () => (pending ||= load().then(
    (m) => { loaded = m.default; return m; },
    (err) => { pending = null; throw err; }
  ));
  // Not React's own lazy: after a wait, however short, that holds the screen
  // back until 300 ms have gone by, and the page is empty all that time.
  function Screen(props) {
    const [Shown, setShown] = useState(() => loaded);
    const [failed, setFailed] = useState(null);
    // Only a screen he's actually opening reloads the page when its file won't
    // load. A background fetch that fails is tried again when it's needed.
    useEffect(() => {
      if (!Shown) preload().then(() => setShown(() => loaded), (err) => { reloadOnce(); setFailed(err); });
    }, [Shown]);
    if (failed) throw failed;
    return Shown ? createElement(Shown, props) : null;
  }
  loaders.push(preload);
  return Screen;
}

// Every screen's file, one after another, while the browser has nothing else
// to do.
export function preloadScreens() {
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
  idle(() => {
    loaders.reduce((prev, load) => prev.then(() => load().catch(() => {})), Promise.resolve());
  });
}
