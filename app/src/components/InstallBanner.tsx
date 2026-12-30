import { useEffect, useState } from 'react';

interface InstallEvent extends Event {
  prompt(): void;
  userChoice: Promise<unknown>;
}
let waiting: InstallEvent | null = null,
  tell = () => {};
// the browser says once, early, that the site can be installed: keep it until the home page asks
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  waiting = e as InstallEvent;
  tell();
});

/** "Add Tempo to your home screen", when the browser allows it. */
export function InstallBanner() {
  const [ready, setReady] = useState(!!waiting),
    ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  useEffect(() => {
    tell = () => setReady(true);
    return () => {
      tell = () => {};
    };
  }, []);
  if (matchMedia('(display-mode: standalone)').matches || !(ready || ios)) return null;
  async function install() {
    const e = waiting;
    if (!e) return;
    e.prompt();
    await e.userChoice;
    waiting = null;
    setReady(false);
  }
  return (
    <aside className="install">
      <span>
        <b>Add Tempo to your home screen.</b>
        {` It opens like an app and works without internet.${ios ? ' In Safari, tap Share, then “Add to Home Screen”.' : ''}`}
      </span>
      {!ios && (
        <button className="btn btn-go" type="button" onClick={() => void install()}>
          Install
        </button>
      )}
    </aside>
  );
}
