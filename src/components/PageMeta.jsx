import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { posts } from '../data';

// One place for every page's title and description. Google reads these
// (it runs the page's JavaScript), and so does the browser tab.
const SITE = process.env.REACT_APP_SITE_URL || 'https://johnson-portfolio-olive.vercel.app';
const NAME = 'Johnson Okafor';

const PAGES = {
  '/': {
    title: `${NAME} — Product Designer, UI/UX & Frontend Developer`,
    description: 'Product designer, UI/UX designer and frontend developer in Lagos. Five years designing and building software, from a no-code page builder to live commerce stores.',
  },
  '/work': {
    title: `Case studies — ${NAME}`,
    description: 'Case studies: a no-code page builder with 1,000+ blocks, live commerce stores and a brand system, from research to shipped code.',
  },
  '/designs': {
    title: `Designs — ${NAME}`,
    description: 'Interface and product design work by Johnson Okafor: apps, dashboards and design systems.',
  },
  '/sites': {
    title: `Live sites — ${NAME}`,
    description: 'Websites and stores Johnson Okafor designed and built, live today.',
  },
  '/writing': {
    title: `Writing — ${NAME}`,
    description: () => `${posts.length} articles on product design, UX and frontend development by Johnson Okafor.`,
  },
  '/about': {
    title: `About — ${NAME}`,
    description: 'About Johnson Okafor, a product designer and frontend developer in Lagos who designs and builds what he designs.',
  },
  '/contact': {
    title: `Contact — ${NAME}`,
    description: 'Hire Johnson Okafor for product design, UI/UX or frontend work. Open to remote roles.',
  },
};

function setMeta(selector, attr, value) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(selector.startsWith('link') ? 'link' : 'meta');
    const m = selector.match(/\[(\w+(?::\w+)?)="([^"]+)"\]/);
    if (m) el.setAttribute(m[1], m[2]);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

export default function PageMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = PAGES[pathname] || PAGES['/'];
    const description = typeof page.description === 'function' ? page.description() : page.description;
    const url = SITE + (PAGES[pathname] ? pathname : '/');
    document.title = page.title;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', page.title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('meta[name="twitter:title"]', 'content', page.title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('link[rel="canonical"]', 'href', url);
  }, [pathname]);
  return null;
}
