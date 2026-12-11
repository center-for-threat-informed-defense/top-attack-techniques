import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { deriveTechniquesWithPrevalence } from "./deriveTechniquesWithPrevalence.ts";

const techniques = JSON.parse(
  readFileSync(new URL("../data/Techniques.json", import.meta.url), "utf8"),
);

describe("deriveTechniquesWithPrevalence", () => {
  it("overrides supplied prevalence, assigns zero to omissions, and preserves the base list", () => {
    const baseTechniques = structuredClone(techniques.slice(0, 2));
    const [firstTechnique, secondTechnique] = baseTechniques;
    const originalFirstPrevalence = firstTechnique.prevalence_score;
    const originalSecondPrevalence = secondTechnique.prevalence_score;

    const derivedTechniques = deriveTechniquesWithPrevalence(baseTechniques, [
      { Technique: firstTechnique.tid, Prevalence: 0.75 },
    ]);

    assert.equal(derivedTechniques[0].prevalence_score, 0.75);
    assert.equal(
      derivedTechniques[0].cumulative_score,
      firstTechnique.choke_point_score +
        0.75 +
        firstTechnique.actionability_score.combined_score,
    );
    assert.equal(derivedTechniques[1].prevalence_score, 0);
    assert.equal(baseTechniques[0].prevalence_score, originalFirstPrevalence);
    assert.equal(baseTechniques[1].prevalence_score, originalSecondPrevalence);
  });

  it("uses zero for missing actionability scores in the bundled techniques", () => {
    const [firstTechnique, ...remainingTechniques] = techniques;
    const technique = {
      ...firstTechnique,
      actionability_score: { ...firstTechnique.actionability_score, combined_score: undefined },
    };
    const derivedTechniques = deriveTechniquesWithPrevalence([technique, ...remainingTechniques], [
      { Technique: technique.tid, Prevalence: 0.5 },
    ]);

    assert.equal(derivedTechniques[0].cumulative_score, technique.choke_point_score + 0.5);
    assert.ok(derivedTechniques.every(({ cumulative_score }) => Number.isFinite(cumulative_score)));
  });

  it("rejects duplicate uploaded technique IDs", () => {
    const baseTechniques = structuredClone(techniques.slice(0, 1));
    const techniqueId = baseTechniques[0].tid;

    assert.throws(
      () =>
        deriveTechniquesWithPrevalence(baseTechniques, [
          { Technique: techniqueId, Prevalence: 0.1 },
          { Technique: techniqueId, Prevalence: 0.2 },
        ]),
      { message: `Duplicate technique ID in uploaded prevalence: ${techniqueId}.` },
    );
  });
});
