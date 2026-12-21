import { h } from '../dom.js';
import { sourceUrl } from '../logic.js';

export function renderSources(root, { studies, sources }) {
  root.append(h('ol', { class: 'references' }, studies.map((study) => {
    const quoted = sources[study.quote.source];
    return h('li', {},
      h('p', {}, study.citation, ' ', h('a', { href: `https://doi.org/${study.doi}` }, `doi:${study.doi}`), ` Licence: ${study.licence}.`),
      h('p', { class: 'reference-note' }, 'In the authors’ words: “', study.quote.text, '” ',
        h('a', { href: sourceUrl(quoted, study), target: '_blank', rel: 'noopener' }, quoted.where)),
      h('p', { class: 'reference-note' }, 'Hi Knowledge sheet: ', study.sheetCode, '. ', study.sheetNote));
  })));
}
