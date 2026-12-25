import { useEffect, useState } from 'react';
import { audio } from './game/audio';
import ExpeditionApp from './ExpeditionApp';
import MysteryApp from './mystery/MysteryApp';

/** Два квести в одному файлі: «Таємниця Зниклого Опівночі» (типовий) і «Експедиція у 2027 рік» (#/expedition). */
export default function App() {
  const [route, setRoute] = useState(() => window.location.hash);
  useEffect(() => {
    const h = () => {
      audio.stopAmbient();
      setRoute(window.location.hash);
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return route === '#/expedition' ? <ExpeditionApp key="expedition" /> : <MysteryApp key="mystery" />;
}
