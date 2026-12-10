export interface CumulativeScoreComponents {
  chokePointScore: number;
  prevalenceScore: number;
  actionabilityScore?: number | null;
  coverageAdjustment?: number;
}

/**
 * Calculates the base technique score from the methodology components.
 * Missing actionability scores contribute zero.
 *
 * The optional coverage adjustment represents the sum of any workbook-side
 * coverage adjustments. Runtime monitoring adjustments remain separate.
 */
export function calculateCumulativeScore({
  chokePointScore,
  prevalenceScore,
  actionabilityScore,
  coverageAdjustment = 0,
}: CumulativeScoreComponents): number {
  return (
    (chokePointScore + prevalenceScore + (actionabilityScore ?? 0)) *
    (1 + coverageAdjustment)
  );
}
