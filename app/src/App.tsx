/* The page: header, the screen that fits the address, and the coach window. Addresses look like #learn-petrov-0. */
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { CoachPicker } from './components/CoachPicker';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type Section } from './components/Header';
import { Hello } from './components/Hello';
import { Catalog } from './components/Openings';
import { leaveBoard } from './core/coach';
import { levels, opening, OPENINGS } from './core/levels';
import { useTheme } from './hooks/useTheme';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Levels } from './screens/Levels';
import { Quiz } from './screens/Quiz';

// the rest loads when it is opened, so the first page stays small
const Explore = lazy(() => import('./screens/Explore').then(m => ({ default: m.Explore })));
const Punish = lazy(() => import('./screens/Punish').then(m => ({ default: m.Punish })));
const RandomLines = lazy(() => import('./screens/RandomLines').then(m => ({ default: m.RandomLines })));
const Positions = lazy(() => import('./screens/Positions').then(m => ({ default: m.Positions })));
const Mistakes = lazy(() => import('./screens/Mistakes').then(m => ({ default: m.Mistakes })));
const Drill = lazy(() => import('./screens/Mistakes').then(m => ({ default: m.Drill })));
const Progress = lazy(() => import('./screens/Progress').then(m => ({ default: m.Progress })));
const PlayOut = lazy(() => import('./screens/PlayOut').then(m => ({ default: m.PlayOut })));
const PuzzlesHome = lazy(() => import('./screens/Puzzles').then(m => ({ default: m.PuzzlesHome })));
const PuzzleLevels = lazy(() => import('./screens/Puzzles').then(m => ({ default: m.PuzzleLevels })));
const Puzzle = lazy(() => import('./screens/Puzzles').then(m => ({ default: m.Puzzle })));
const Games = lazy(() => import('./screens/Games').then(m => ({ default: m.Games })));
const Check = lazy(() => import('./screens/Check').then(m => ({ default: m.Check })));
const Report = lazy(() => import('./screens/Report').then(m => ({ default: m.Report })));
const HabitPage = lazy(() => import('./screens/Habit').then(m => ({ default: m.HabitPage })));
const Plan = lazy(() => import('./screens/Plan').then(m => ({ default: m.Plan })));
const Fix = lazy(() => import('./screens/Fix').then(m => ({ default: m.Fix })));
const Settings = lazy(() => import('./screens/Settings').then(m => ({ default: m.Settings })));

interface Screen {
  section: Section;
  title: string;
  show: ReactNode;
}
/** "learn-ruy-lopez-3" → the lesson screen for the Ruy Lopez, level 4. */
export function screenFor(address: string): Screen {
  const view = address.split('-')[0],
    rest = address.slice(view.length + 1),
    cut = rest.lastIndexOf('-'),
    name = rest.slice(0, cut),
    n = +rest.slice(cut + 1);
  const level = (show: (op: string) => ReactNode, title: string): Screen => ({
    section: 'levels',
    title,
    show: levels(name)[n] ? show(opening(name).id) : <GoTo href={`#levels-${opening(name).id}`} />,
  });
  switch (view) {
    case 'openings':
      return {
        section: 'openings',
        title: 'All openings',
        show: (
          <div className="wrap">
            <div className="page-head">
              <Hello title="Choose your opening">{`${OPENINGS.length} openings, for White and for Black. I teach you every line, then I quiz you.`}</Hello>
            </div>
            <Catalog />
          </div>
        ),
      };
    case 'levels':
      return { section: 'levels', title: 'Levels', show: <Levels op={rest} /> };
    case 'tree':
      return { section: 'levels', title: 'Whatever they play', show: <Levels op={rest} toTree /> };
    case 'learn':
      return level(op => <Learn op={op} index={n} />, 'Learn');
    case 'quiz':
      return level(op => <Quiz op={op} which={n} />, 'Quiz');
    case 'play':
      return level(op => <PlayOut op={op} index={n} />, 'Play it out');
    case 'review':
      return { section: 'levels', title: 'Review', show: <Quiz op={rest} which="review" /> };
    case 'explore': {
      const [op, moves] = rest.split('-m-');
      return { section: 'explore', title: 'Explore', show: <Explore op={op} moves={moves} /> };
    }
    case 'punish':
      return { section: 'punish', title: 'Punish', show: <Punish op={rest} /> };
    case 'mix':
      return { section: 'levels', title: 'Random full lines', show: <RandomLines op={rest} /> };
    case 'positions':
      return { section: 'levels', title: 'Random positions', show: <Positions op={rest} /> };
    case 'mistakes':
      return { section: 'home', title: 'Mistake bank', show: <Mistakes op={rest} /> };
    case 'drill':
      return { section: 'home', title: 'Drill', show: <Drill spec={rest} /> };
    case 'progress':
      return { section: 'levels', title: 'Progress', show: <Progress op={rest} /> };
    case 'puzzles':
      return { section: 'puzzles', title: 'Puzzles', show: rest ? <PuzzleLevels type={rest} /> : <PuzzlesHome /> };
    case 'puzzle':
      return { section: 'puzzles', title: 'Puzzle', show: <Puzzle type={name} level={n} /> };
    case 'games':
      return { section: 'games', title: 'My games', show: <Games /> };
    case 'check':
      return { section: 'games', title: 'Checking your games', show: <Check /> };
    case 'report':
      return { section: 'games', title: 'Your mistake report', show: <Report /> };
    case 'habit':
      return { section: 'games', title: 'Your habit', show: <HabitPage habit={rest} /> };
    case 'plan':
      return { section: 'games', title: 'Training plan', show: <Plan /> };
    case 'fix':
      return { section: 'games', title: 'Fix your mistakes', show: <Fix spec={rest} /> };
    case 'settings':
    case 'options':
      return { section: 'settings', title: 'Settings', show: <Settings /> };
    default:
      return { section: 'home', title: view === 'home' ? 'My openings' : '', show: <Home /> };
  }
}
function GoTo({ href }: { href: string }) {
  useEffect(() => {
    location.hash = href;
  }, [href]);
  return null;
}

export function App() {
  // only a real change of address opens a new screen (Explore also writes the address, quietly)
  const [address, setAddress] = useState(() => location.hash.slice(1)),
    { section, title, show } = screenFor(address);
  useEffect(() => {
    const read = () => setAddress(location.hash.slice(1));
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  useTheme();
  useEffect(() => {
    document.title = `${title ? `${title} · ` : ''}Tempo`;
    scrollTo(0, 0);
    return leaveBoard;
  }, [address, title]);
  return (
    <>
      <Header section={section} route={address} />
      <main id="main" tabIndex={-1} key={address}>
        <ErrorBoundary>
          <Suspense fallback={null}>{show}</Suspense>
        </ErrorBoundary>
      </main>
      <CoachPicker />
    </>
  );
}
