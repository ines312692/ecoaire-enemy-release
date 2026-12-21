/**
 * Pure functions behind the interface. No DOM access, so every rule that
 * decides what the reader sees can be tested in Node.
 */

/** Link to a source: a figure or table page, an anchor, or the exact passage. */
export function sourceUrl(source, study) {
  if (source.path) return study.page + source.path;
  if (source.anchor) return `${study.page}#${source.anchor}`;
  // encodeURIComponent leaves "-" untouched, but it is a delimiter in text fragments.
  const passage = encodeURIComponent(source.find).replace(/-/g, '%2D');
  return `${study.page}#:~:text=${passage}`;
}

/** Total number of comparisons per verdict in one test. */
export function countVerdicts(test) {
  const counts = { supports: 0, neutral: 0, contradicts: 0 };
  for (const outcome of test.outcomes) counts[outcome.verdict] += outcome.n;
  return counts;
}

/** One word for a test that may hold several comparisons. */
export function overallVerdict(test) {
  const present = Object.entries(countVerdicts(test)).filter(([, n]) => n > 0);
  return present.length === 1 ? present[0][0] : 'mixed';
}

/**
 * Decide whether two tests differ in measurement or in meaning.
 *
 * A facet belongs to meaning if changing it changes which statement the data
 * could prove wrong. It belongs to measurement if it only changes how the same
 * statement is estimated. The facets are assigned to a kind in data/tests.json.
 */
export function compareTests(a, b, facets) {
  const rows = Object.entries(facets).map(([id, facet]) => ({
    id,
    ...facet,
    a: a.facets[id],
    b: b.facets[id],
    same: a.facets[id] === b.facets[id],
  }));
  const differs = (kind) => rows.some((row) => row.kind === kind && !row.same);
  const claimDiffers = rows.some((row) => row.id === 'claim' && !row.same);

  let relation = 'identical';
  if (claimDiffers) relation = 'different-claim';
  else if (differs('meaning')) relation = 'shifted-claim';
  else if (differs('measurement')) relation = 'measurement';

  return { rows, relation };
}

/**
 * Verdict for one native lineage against the invader in Galipaud et al. 2017.
 * Groups that share a letter in the figure do not differ at the 0.05 level.
 */
export function lineageVerdict(measure, lineage, invader) {
  const native = lineage[measure];
  const other = invader[measure];
  if (measure === 'mortality') {
    return native.signal && !other.signal ? 'supports' : 'neutral';
  }
  const sharesLetter = [...native.letters].some((letter) => other.letters.includes(letter));
  if (sharesLetter) return 'neutral';
  return native.value > other.value ? 'supports' : 'contradicts';
}

/** Least-squares line through [x, y] pairs. */
export function linearFit(points) {
  const n = points.length;
  const meanX = points.reduce((sum, [x]) => sum + x, 0) / n;
  const meanY = points.reduce((sum, [, y]) => sum + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (const [x, y] of points) {
    sxy += (x - meanX) * (y - meanY);
    sxx += (x - meanX) ** 2;
  }
  const slope = sxy / sxx;
  return { slope, intercept: meanY - slope * meanX };
}

/** Share of variance a term explains once the other terms are set aside. */
export function partialEtaSquared(f, errorDf) {
  return f / (f + errorDf);
}
