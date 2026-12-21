import { loadData } from './data.js';
import { h } from './dom.js';
import { renderBackground } from './views/background.js';
import { renderCompare } from './views/compare.js';
import { renderEvidence } from './views/evidence.js';
import { renderFigures } from './views/figures.js';
import { renderMeaning } from './views/meaning.js';
import { renderSources } from './views/sources.js';

const mount = (id) => document.getElementById(id);
const views = [...document.querySelectorAll('.view')];
const links = [...document.querySelectorAll('.site-header nav a')];

/** Show the view named in the address, so every view can be linked to. */
function showView({ moveFocus = true } = {}) {
  const current = views.find((view) => `#${view.id}` === location.hash) ?? views[0];
  for (const view of views) view.hidden = view !== current;

  const index = links.findIndex((link) => link.hash === `#${current.id}`);
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const next = links[(index + 1) % links.length];
  const nextLink = mount('next-view');
  nextLink.href = next.hash;
  nextLink.textContent = `Next: ${next.textContent}`;

  if (moveFocus) {
    window.scrollTo(0, 0);
    current.querySelector('h1').focus({ preventScroll: true });
  }
}

try {
  const data = await loadData();
  const figures = renderFigures(mount('data-view'), data, {
    onShowTest(id) {
      evidence.openTest(id);
      location.hash = '#evidence';
    },
  });
  const evidence = renderEvidence(mount('map-view'), data, {
    onShowData(test) {
      figures.open(test);
      location.hash = '#data';
    },
  });
  renderMeaning(mount('meaning-view'), data, {
    onPickOnMap() {
      evidence.startCompare();
      location.hash = '#evidence';
    },
  });
  renderCompare(mount('compare-view'), data);
  renderBackground(mount('background-view'), data);
  renderSources(mount('sources-view'), data);
} catch (error) {
  console.error(error);
  mount('load-error').append(h('p', {},
    'The study data could not be loaded. If you opened index.html directly from disk, start a local server as described in the README.'));
  mount('load-error').hidden = false;
}

window.addEventListener('hashchange', () => {
  if (views.some((view) => `#${view.id}` === location.hash)) showView();
});
showView({ moveFocus: false });
