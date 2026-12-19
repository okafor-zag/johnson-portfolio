import { posts, latest, series } from '../data';

// Medium dates arrive as 2026-12-18; show them as "18 Dec 2026".
function nice(date) {
  if (!date) return '';
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function Post({ p }) {
  return (
    <a className="post" href={p.url} target="_blank" rel="noopener noreferrer">
      <div className="meta">{p.meta}{p.date ? ` · ${nice(p.date)}` : ''}</div>
      <h3>{p.title}</h3>
      <span className="read">Read on Medium →</span>
    </a>
  );
}

export default function Writing() {
  return (
    <main>
      <section className="sec">
        <div className="container">
          <p className="eyebrow">Writing</p>
          <h2 className="title">I write about <em>the work</em></h2>
          <p className="sub" style={{ marginBottom: '2.4rem' }}>
            First place at the Zaycodes WriteTech Bootcamp, and I&apos;ve kept at it since. {posts.length} articles
            on Medium, from design to React engineering, because the things that trip people up are worth
            writing down.
          </p>

          {latest.length > 0 && (
            <>
              <p className="eyebrow">Latest</p>
              <div className="posts" style={{ marginBottom: '2.6rem' }}>
                {latest.map((p) => <Post p={p} key={p.url} />)}
              </div>
            </>
          )}

          {series.length > 0 && (
            <>
              <p className="eyebrow">The React series</p>
              <div className="posts">
                {series.map((p) => <Post p={p} key={p.url} />)}
              </div>
            </>
          )}

          <a className="go" href="https://medium.com/@johnsonzagazor06" target="_blank" rel="noopener noreferrer">
            All articles on Medium →
          </a>
        </div>
      </section>
    </main>
  );
}
