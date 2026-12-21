async function load(name) {
  const response = await fetch(new URL(`../data/${name}.json`, import.meta.url));
  if (!response.ok) throw new Error(`data/${name}.json returned status ${response.status}`);
  return response.json();
}

const byId = (items) => Object.fromEntries(items.map((item) => [item.id, item]));

/** Load the four data files and index them for lookup. */
export async function loadData() {
  const [hypothesis, { studies, sources }, evidence, figures] = await Promise.all(
    ['hypothesis', 'studies', 'tests', 'figures'].map(load),
  );
  return {
    hypothesis,
    studies,
    sources,
    figures,
    ...evidence,
    studyById: byId(studies),
    testById: byId(evidence.tests),
    claimById: byId(hypothesis.claims),
  };
}
