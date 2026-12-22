# Enemy release in fresh water

An interactive comparison of how three freshwater studies interpret, measure and test one hypothesis from invasion biology. Submitted for the EcoAIRE candidate screening task, Ref. 44/2026.

**Application:** https://ines312692.github.io/ecoaire-enemy-release/

![Evidence map: the tests of three studies placed on a chain of five claims, with a symbol for each verdict](docs/screenshots/evidence-map.png)

## The question

The enemy release hypothesis says that the absence of enemies in the exotic range is a cause of invasion success ([Hi Knowledge network](https://v2020.hi-knowledge.org/invasion-biology/)). That sentence holds a chain of claims. The application places every test from the three papers on the claim it can confirm or refute.

| Claim | Sheath et al. 2015, fishes | Galipaud et al. 2017, amphipod | Huang et al. 2024, water plant |
|---|---|---|---|
| 1. Enemies are left behind | Supports for original parasites, neutral once new ones are counted | Not tested | Not tested |
| 2. Fewer enemies than natives | Neutral | Mixed, depends on the native lineage | Not tested |
| 3. Enemies do it less harm | Not tested | Supports against five of seven lineages | Not tested |
| 4. It performs better without them | Not tested | Not tested | Neutral on average, support in one treatment |
| 5. It invades successfully | Not measured | Not measured | Not measured |

## What you can do in the application

- **Pick a definition.** On the evidence map, choose one of the five claims. The studies that test it stay lit, and the summary changes to what they found.
- **Read a test.** Select any of ten tests. A panel opens beside the map with its hypothesis, operationalization, context and evidence, each linked to the paper.
- **Compare two tests on the map.** A line joins them and says whether they differ in measurement or in meaning. The panel lists where.
- **Go to the data.** From a test, open the figure behind it. There, one decision per study changes the verdict: which parasites count, which native lineage is the yardstick, which plant response is measured.
- **Compare the studies.** One sentence per study and question. Open a row for the full answer, the authors' own reading and the sources.
- **Check the background.** The About view holds the expert counts behind the hypothesis, the reasons for choosing these studies, and the references.

Each source link names its section, figure or table. Links to passages also carry a [text fragment](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment/Text_fragments), so browsers that support it scroll to the sentence and highlight it; links to figures and tables open them directly. A view can be shared, for example [the main effect of herbivory](https://ines312692.github.io/ecoaire-enemy-release/?test=huang-main#evidence) or [two tests that differ in meaning](https://ines312692.github.io/ecoaire-enemy-release/?compare=sheath-home,huang-main#evidence).

| | |
|---|---|
| ![One test open beside the map](docs/screenshots/test-detail.png) | ![Two tests joined on the map, with the kind of difference](docs/screenshots/measurement-or-meaning.png) |
| ![Seven native lineages compared with the invader](docs/screenshots/inside-the-data.png) | ![The three studies side by side](docs/screenshots/studies-compared.png) |

## Method

**Choice of hypothesis and studies.** The expert-annotated sheet for enemy release holds 248 annotated tests. Nineteen, from 14 papers, are freshwater. Seventeen of these measure infestation, two measure performance and none is an experiment. Sheath et al. was taken from the sheet (row 239) as an expert-coded anchor. The other two were chosen because they reach claims that the freshwater part of the sheet leaves thin: harm to the host, and performance under experimental removal of the enemy. All three are open access.

**Extraction.** Each paper was read for its hypothesis, operationalization, context and evidence. Every statement is paraphrased and stored with the section, figure or table it rests on. One short quotation per paper is kept.

**Formal claims.** Claims 1, 2, 4 and 5 use formal statements from Heger et al. (2024), Table 2, with their Wikidata identifiers. For claim 3 the closest published statement is used, and the application says where it does not fit.

**Verdicts.** They follow the reported statistics. A significant difference in the predicted direction supports a claim, one in the opposite direction contradicts it, and anything else is neutral. The authors' own conclusions are shown separately, because they do not always match.

**Measurement or meaning.** Each test is described by six facets. Claim, baseline and the enemies that count belong to meaning, because changing them changes which statement the data could prove wrong. Quantity, unit and design belong to measurement, because changing them only changes how that statement is estimated. The rule is in [`src/logic.js`](src/logic.js).

**Limits.** Three studies illustrate a problem and do not settle the hypothesis. The coding was done once, without a second coder. Values for Galipaud et al. were read from figures by eye. Partial eta squared for Huang et al. is derived from the printed F values.

## Repository

```
index.html               page structure and fixed text
src/data.js              loads the data files
src/logic.js             rules and statistics, no DOM access
src/dom.js, shared.js    small helpers for elements, controls and source links
src/comparison.js        how two tests differ, used by two views
src/views/               one module per view, plus one per figure
data/hypothesis.json     claims, formal statements, counts from Hi Knowledge
data/studies.json        studies, four-part summaries, register of sources
data/tests.json          ten tests with verdicts, facets and sources
data/figures.json        values behind the three figures
data/hi-knowledge-freshwater.csv   the 19 freshwater rows of the annotated sheet
tests/                   checks for the rules and for the extracted data
```

The application is static: it has no runtime dependencies and no build step. Fonts are served from the repository, so no request goes to a third party.

```bash
npm start    # serves the folder at http://localhost:3000 (downloads the small `serve` package on first use)
npm test     # runs the checks
```

Both need Node.js 20 or later. Any other static server works too, for example `python -m http.server 8000`.

The tests compare the extracted data with numbers printed in the papers:

- the shared parasite species add up to the reported 8.5%;
- refitting the plotted points gives the reported slopes, 0.22 and 0.21;
- the letters in Figures 2 and 3 of Galipaud et al. reproduce every verdict count;
- the P values of Huang et al. follow from their F values.

## Points to know when reading the papers

- **Galipaud et al., Figure 2.** The text calls prevalence in lineage Gf-VII similar to the invader. The letters in the figure mark them as different. The application follows the figure.
- **Galipaud et al., Table 1.** The caption places differences in β1 below the diagonal. The text matches the numbers only if they are above it. The pairwise values are not used.
- **Sheath et al., Figure 2.** R² = 0.51 appears with two different F values. Only the slope and its interval are used.
- **Huang et al.** The abstract reports support for enemy release. The main effect of herbivory on total biomass is not significant (F = 0.87, P = 0.352).

## References

1. Sheath, D. J., Williams, C. F., Reading, A. J. and Britton, J. R. (2015). Parasites of non-native freshwater fishes introduced into England and Wales suggest enemy release and parasite acquisition. *Biological Invasions* 17, 2235–2246. https://doi.org/10.1007/s10530-015-0857-8 (CC BY 4.0)
2. Galipaud, M., Bollache, L. and Lagrue, C. (2017). Variations in infection levels and parasite-induced mortality among sympatric cryptic lineages of native amphipods and a congeneric invasive species: Are native hosts always losing? *International Journal for Parasitology: Parasites and Wildlife* 6, 439–447. https://doi.org/10.1016/j.ijppaw.2017.04.005 (CC BY-NC-ND 4.0)
3. Huang, R., Oduor, A. M. O., Yan, Y., Yu, W., Chao, C., Dong, L., Jin, S. and Li, F. (2024). Nutrient enrichment, propagule pressure, and herbivory interactively influence the competitive ability of an invasive alien macrophyte *Myriophyllum aquaticum*. *Frontiers in Plant Science* 15, 1411767. https://doi.org/10.3389/fpls.2024.1411767 (CC BY)
4. Heger, T., Jeschke, J. M., Bernard-Verdier, M., Musseau, C. L. and Mietchen, D. (2024). Hypothesis Description: Enemy Release Hypothesis. *Research Ideas and Outcomes* 10, e107393. https://doi.org/10.3897/rio.10.e107393 (CC BY 4.0)
5. Hi Knowledge, invasion biology hypothesis network and annotated sheet `Hi-K_Enemy_release.xlsx`, companion to Jeschke, J. M. and Heger, T. (eds.) (2018). *Invasion Biology: Hypotheses and Evidence*. CABI. https://v2020.hi-knowledge.org/invasion-biology/

## Use of AI tools

This project was made with the assistance of Claude (Anthropic).

## Licence

Code: MIT, see [LICENSE](LICENSE). My own text and the structured summaries in `data/`: CC BY 4.0. Short quotations from the papers remain under each paper's licence (listed in the references). `data/hi-knowledge-freshwater.csv` reproduces 19 rows of the Hi Knowledge sheet for reference; it belongs to its authors, and the Hi Knowledge website states no licence. Barlow: SIL Open Font License. The red accent and slate follow the public website of TIB. Its logo is not used, and this is not an official TIB publication. No figures from the papers are reproduced.

Ines Tmimi, December 2026
