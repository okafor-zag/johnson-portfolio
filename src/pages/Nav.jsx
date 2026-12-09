import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';

const links = [
  ['/', 'Home'],
  ['/work', 'Work'],
  ['/designs', 'Designs'],
  ['/sites', 'Sites'],
  ['/writing', 'Writing'],
  ['/about', 'About'],
];

export default function Nav() {
  // Below 860px the links used to be display:none with nothing in their
  // place, so a phone had no way to reach any page but the one it landed on.
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const panel = useRef(null);

  // Tapping a link navigates without unmounting the nav, so the panel has to
  // be closed here or it stays open over the new page.
  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onClick = (e) => {
      if (!e.target.closest('.nav-in')) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [open]);

  return (
    <nav className="nav">
      <div className="container nav-in">
        <Link className="brand" to="/">Johnson <em>Okafor</em></Link>

        <div className="nav-links">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
              {label}
            </NavLink>
          ))}
        </div>

        <Link className="nav-cta" to="/contact">Hire me</Link>

        <button
          type="button"
          className={`nav-toggle${open ? ' open' : ''}`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="nav-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span /><span /><span />
        </button>

        <div id="nav-menu" ref={panel} className={`nav-menu${open ? ' open' : ''}`} hidden={!open}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
              {label}
            </NavLink>
          ))}
          <Link className="nav-menu-cta" to="/contact">Hire me</Link>
        </div>
      </div>
    </nav>
  );
}
