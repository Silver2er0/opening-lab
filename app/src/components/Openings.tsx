/* Choosing an opening: the star, the menu and the catalogue. */
import { useMemo, useState } from 'react';
import { isArabic, t } from '../core/i18n';
import { levels, OPENINGS, status } from '../core/levels';
import type { Opening, Position } from '../core/types';
import { isFav, toggleFav } from '../core/user';
import { useUser } from '../hooks/useUser';
import * as C from '../core/chess';
import { findSan, plural, sideName } from '../lib/chessText';
import { Icon, StarShape } from './Icon';
import { MiniBoard } from './MiniBoard';
import { Piece } from './Piece';

export const passedCount = (o: Opening) => levels(o.id).filter((_, i) => status(o.id, i).passed).length;

/** The star that adds an opening to My openings. */
export function FavButton({ op, big = false }: { op: Opening; big?: boolean }) {
  useUser();
  const on = isFav(op.id);
  return (
    <button
      type="button"
      className={big ? 'fav-pill' : 'star-btn'}
      aria-pressed={on}
      aria-label={on ? `Remove ${op.name} from My openings` : `Add ${op.name} to My openings`}
      onClick={() => toggleFav(op.id)}
    >
      <StarShape />
      {big && <span>{on ? 'In My openings' : 'Add to My openings'}</span>}
    </button>
  );
}

/** White repertoires, and Black defences by White's first move. */
function groups(list: Opening[]) {
  const out = new Map<string, Opening[]>();
  for (const o of list) {
    const name = o.userSide === 'white' ? 'Openings for White' : `Defences against 1. ${o.tree[0].san}`;
    out.set(name, [...(out.get(name) || []), o]);
  }
  return [...out];
}
export function OpeningSelect({ view, op }: { view: string; op: string }) {
  return (
    <div className="picker">
      <label htmlFor="op-pick">Opening</label>
      <span className="select">
        <select
          id="op-pick"
          value={op}
          onChange={e => {
            location.hash = `#${view}-${e.target.value}`;
          }}
        >
          {groups(OPENINGS).map(([name, items]) => (
            <optgroup key={name} label={name}>
              {items.map(o => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </span>
      <a className="btn btn-quiet" href="#openings">
        See all openings
      </a>
    </div>
  );
}

const named = new Map<string, Position>();
/** The position an opening is named after. */
export function openingPosition(o: Opening): Position {
  if (!named.has(o.id)) {
    let pos = C.start();
    for (const san of o.moves
      .split(/\s+/)
      .map(x => x.replace(/^\d+\.+/, ''))
      .filter(Boolean)) {
      const m = findSan(pos, san);
      if (!m) break;
      pos = C.apply(pos, m);
    }
    named.set(o.id, pos);
  }
  return named.get(o.id)!;
}

const SIDES = { all: 'All', mine: 'My openings', white: 'I play White', black: 'I play Black' };
export function Catalog() {
  useUser();
  const [side, setSide] = useState<keyof typeof SIDES>('all'),
    [query, setQuery] = useState(''),
    q = query.trim().toLowerCase();
  const text = useMemo(
    () =>
      new Map(OPENINGS.map(o => [o.id, [o.name, o.moves, o.intro, ...(isArabic ? [t(o.name), t(o.intro)] : [])].join(' ').toLowerCase()])),
    [],
  );
  const shown = OPENINGS.filter(
    o => (side === 'all' || (side === 'mine' ? isFav(o.id) : o.userSide === side)) && (!q || text.get(o.id)!.includes(q)),
  );
  return (
    <>
      <div className="cat-tools">
        <div className="seg" role="group" aria-label="Show openings for">
          {(Object.keys(SIDES) as (keyof typeof SIDES)[]).map(s => (
            <button key={s} type="button" aria-pressed={s === side} onClick={() => setSide(s)}>
              {SIDES[s]}
            </button>
          ))}
        </div>
        <label className="search">
          <span className="visually-hidden">Search openings</span>
          <Icon name="search" />
          <input
            type="search"
            placeholder="Search, e.g. Sicilian or d4"
            autoComplete="off"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div id="cat-list">
        {!shown.length && (
          <p className="cat-empty">
            {side === 'mine' && !q
              ? 'No favourites yet. Tap the star next to an opening to add it to My openings.'
              : `No opening matches “${query}”. Try a name like “Gambit” or a move like “c4”.`}
          </p>
        )}
        {groups(shown).map(([name, items]) => (
          <section key={name} className="cat-group">
            <h3>
              <span>{name}</span> <span className="cat-n">{items.length}</span>
            </h3>
            <div className="op-cards">
              {items.map(o => (
                <OpeningCard key={o.id} op={o} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
function OpeningCard({ op }: { op: Opening }) {
  const n = levels(op.id).length,
    passed = passedCount(op);
  return (
    <article className="op-card">
      <div className="op-thumb">
        <MiniBoard pos={openingPosition(op)} flipped={op.userSide === 'black'} label={`${op.name} after ${op.moves}`} />
      </div>
      <div className="op-body">
        <div className="op-head">
          <h4 className="op-name">
            <a className="op-link" href={`#levels-${op.id}`}>
              {op.name}
            </a>
          </h4>
          <span className="op-fav">
            <FavButton op={op} />
          </span>
        </div>
        <div className="op-meta">
          <span className="side">
            <Piece piece={op.userSide === 'white' ? 'K' : 'k'} />
            <span>{sideName(op)}</span>
          </span>
          <span className="op-moves">{op.moves}</span>
        </div>
        <p className="op-intro">{op.intro}</p>
        <div className="op-foot">
          <span className="op-prog">
            <span>{passed ? `${passed} of ${n} levels` : plural(n, 'level')}</span>
            <Meter value={passed / n} />
          </span>
          <span className="op-cta" aria-hidden="true">
            <span>{passed ? 'Continue' : 'Start'}</span>
            <Icon name="next" />
          </span>
        </div>
      </div>
    </article>
  );
}
export const Meter = ({ value }: { value: number }) => (
  <span className="meter">
    <span style={{ width: `${Math.round(100 * value)}%` }} />
  </span>
);
