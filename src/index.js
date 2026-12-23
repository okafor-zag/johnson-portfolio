import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// The site used to live at addresses like /#/work. Google ignores everything
// after a #, so every page looked like the home page to it. Old links that
// people saved or shared are moved to the real address before anything draws.
if (window.location.hash.startsWith('#/')) {
  const path = window.location.hash.slice(1);
  window.history.replaceState(null, '', path + window.location.search);
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<React.StrictMode><App /></React.StrictMode>);
