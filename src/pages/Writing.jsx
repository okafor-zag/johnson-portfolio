import { useEffect, useMemo, useRef, useState } from 'react';
import { posts, series } from '../data';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Covers for posts with no image of their own: one solid colour each, picked
// from the post's address (or its position) so it never changes between visits.
const PALETTES = [
  { bg: '#2B2766', fg: '#C9C2FF' },
  { bg: '#0F4F4A', fg: '#8FE3D6' },
  { bg: '#16152A', fg: '#F0C040' },
  { bg: '#E9E4FF', fg: '#3B30A8' },
  { bg: '#F2D04B', fg: '#16152A' },
  { bg: '#B44A2A', fg: '#FFE3D6' },
];

function hash(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

const titleOf = (p) => p.title.replace(/^\s*#+\s*/, '');

// Three broad topics, worked out from each post's Medium tags and title, so
// the tabs stay short however many different tags Medium hands back.
function topicOf(p) {
  const meta = (p.meta || '').toLowerCase();
  const all = `${meta} ${p.title.toLowerCase()}`;
  if (/career|journey|learning to code|in public/.test(all)) return 'Career';
  const designish = /design|ux|user experience|grid|components|typography|accessib/.test(meta);
  if (/react|javascript|typescript|css|seo|web development|performance|api|state management/.test(all) && !designish) {
    return 'Code';
  }
  if (designish || /design/.test(all)) return 'Design';
  return 'Code';
}

const TOPICS = ['Design', 'Code', 'Career'];

// Medium dates arrive as 2026-12-18; show them as "18 Dec 2026".
function nice(date) {
  if (!date) return '';
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const ext = { target: '_blank', rel: 'noopener noreferrer' };

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

function Cover({ p, shade, className = '' }) {
  if (p.image) {
    return (
      <div className={`mcover ${className}`}>
        <img src={p.image} alt="" loading="lazy" />
      </div>
    );
  }
  const pal = PALETTES[(shade ?? hash(p.url)) % PALETTES.length];
  return (
    <div className={`mcover mcover-plain ${className}`} style={{ background: pal.bg, color: pal.fg }} aria-hidden="true">
      <span>{(p.meta || 'Article').split('·')[0].trim()}</span>
    </div>
  );
}

function Meta({ p }) {
  const bits = [nice(p.date), p.minutes ? `${p.minutes} min read` : ''].filter(Boolean);
  return bits.length ? <div className="mmeta">{bits.join(' · ')}</div> : null;
}

function Chip({ children }) {
  return <span className="mchip">{children}</span>;
}

// A rotating line of the newest posts, like a news site's "don't miss" bar.
function Ticker({ items }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length < 2 || prefersReducedMotion()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 6000);
    return () => clearInterval(t);
  }, [paused, items.length]);

  if (!items.length) return null;
  const p = items[i];
  const step = (d) => setI((n) => (n + d + items.length) % items.length);

  return (
    <div className="mticker" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <span className="mticker-label">Don&apos;t miss</span>
      <a className="mticker-line" href={p.url} {...ext} aria-live="polite" key={p.url}>{titleOf(p)}</a>
      <div className="mticker-nav">
        <button type="button" onClick={() => step(-1)} aria-label="Previous article">‹</button>
        <button type="button" onClick={() => step(1)} aria-label="Next article">›</button>
      </div>
    </div>
  );
}

function Tile({ p, big }) {
  return (
    <a className={`mtile${big ? ' mtile-big' : ''}`} href={p.url} {...ext}>
      <Cover p={p} />
      <div className="mtile-text">
        <Chip>{topicOf(p)}</Chip>
        <h3>{titleOf(p)}</h3>
        {big && p.excerpt && <p>{p.excerpt}</p>}
        <Meta p={p} />
      </div>
    </a>
  );
}

function Card({ p }) {
  return (
    <a className="wcard" href={p.url} {...ext}>
      <div className="wcard-cover">
        <Cover p={p} />
        <Chip>{topicOf(p)}</Chip>
      </div>
      <h3>{titleOf(p)}</h3>
      {p.excerpt && <p>{p.excerpt}</p>}
      <Meta p={p} />
    </a>
  );
}

function Mini({ p }) {
  return (
    <a className="mmini" href={p.url} {...ext}>
      <Cover p={p} className="mmini-cover" />
      <div>
        <h4>{titleOf(p)}</h4>
        <Meta p={p} />
      </div>
    </a>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const PAGE = 6;

export default function Writing() {
  const [topic, setTopic] = useState('All');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const browseRef = useRef(null);

  const counts = useMemo(() => {
    const c = {};
    posts.forEach((p) => { const t = topicOf(p); c[t] = (c[t] || 0) + 1; });
    return c;
  }, []);
  const tabs = ['All', ...TOPICS.filter((t) => counts[t])];

  const hero = posts.slice(0, 4);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => (topic === 'All' || topicOf(p) === topic)
      && (!q || `${p.title} ${p.meta} ${p.excerpt || ''}`.toLowerCase().includes(q)));
  }, [topic, query]);

  useEffect(() => { setShown(PAGE); }, [topic, query]);

  const [lead, ...others] = filtered;
  const side = others.slice(0, 4);
  const grid = others.slice(4, 4 + shown);
  const more = others.length - 4 - grid.length;

  const pickTopic = (t) => {
    setTopic(t);
    setQuery('');
    if (browseRef.current) {
      browseRef.current.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <main className="mag">
      <div className="container">
        <header className="mag-head">
          <div>
            <p className="mag-eyebrow">Writing</p>
            <h1>Notes on design <em>and code</em></h1>
          </div>
          <p className="mag-sub">
            {posts.length} articles on interfaces, design systems and React. First place at the Zaycodes WriteTech
            Bootcamp, and still writing.
          </p>
        </header>

        <Ticker items={posts.slice(0, 5)} />

        {hero.length >= 4 && (
          <section className="mhero" aria-label="Newest articles">
            <h2 className="sr-only">Newest articles</h2>
            <Tile p={hero[0]} big />
            <Tile p={hero[1]} />
            <Tile p={hero[2]} />
            <Tile p={hero[3]} />
          </section>
        )}

        <div className="mbody">
          <section className="mmain" aria-labelledby="browse-h" ref={browseRef}>
            <div className="mtabs">
              <h2 className="mtabs-label" id="browse-h">Browse</h2>
              <div className="mtabs-list" role="group" aria-label="Filter by topic">
                {tabs.map((t) => (
                  <button type="button" key={t} aria-pressed={topic === t}
                    className={topic === t ? 'on' : ''} onClick={() => setTopic(t)}>
                    {t}
                  </button>
                ))}
              </div>
              <label className="msearch">
                <span className="sr-only">Search articles</span>
                <input type="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
              </label>
            </div>

            {!lead && (
              <p className="mempty">
                Nothing matches that yet.{' '}
                <button type="button" onClick={() => { setTopic('All'); setQuery(''); }}>Show everything</button>
              </p>
            )}

            {lead && (
              <div className="mlead">
                <Card p={lead} />
                {side.length > 0 && <div className="mside">{side.map((p) => <Mini p={p} key={p.url} />)}</div>}
              </div>
            )}

            {grid.length > 0 && (
              <div className="mgrid">{grid.map((p) => <Card p={p} key={p.url} />)}</div>
            )}

            {more > 0 && (
              <button type="button" className="mmore" onClick={() => setShown((n) => n + PAGE)}>
                Show {Math.min(more, PAGE)} more
              </button>
            )}
          </section>

          <aside className="maside">
            <div className="mlatest">
              <h2>Latest <em>stories</em></h2>
              <ol>
                {posts.slice(0, 10).map((p) => (
                  <li key={p.url}>
                    <a href={p.url} {...ext}>
                      <span className="mlatest-topic">{topicOf(p)}</span>
                      <span className="mlatest-title">{titleOf(p)}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mtopics">
              <h2>Topics</h2>
              {TOPICS.filter((t) => counts[t]).map((t, i) => (
                <button type="button" key={t} className="mtopic" onClick={() => pickTopic(t)}
                  style={{ background: PALETTES[[0, 2, 1][i % 3]].bg, color: PALETTES[[0, 2, 1][i % 3]].fg }}>
                  <span>{t}</span>
                  <small>{counts[t]} article{counts[t] === 1 ? '' : 's'}</small>
                </button>
              ))}
            </div>
          </aside>
        </div>

        {series.length > 0 && (
          <section className="mseries" aria-labelledby="series-h">
            <h2 id="series-h">The React series <small>{series.length} parts</small></h2>
            <ol>
              {series.map((p, i) => (
                <li key={p.url}>
                  <a href={p.url} {...ext}>
                    <Cover p={p} shade={i} />
                    <span className="mseries-n">Part {i + 1}</span>
                    <span className="mseries-t">{titleOf(p)}</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        <a className="mfollow" href="https://medium.com/@johnsonzagazor06" {...ext}>Follow on Medium →</a>
      </div>
    </main>
  );
}
