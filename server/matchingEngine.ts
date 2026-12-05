import type { ItemReport, MatchBreakdown } from '../src/types';

export interface AlgorithmicEvaluation {
  lostReportId: string;
  foundReportId: string;
  similarityScore: number;
  breakdown: MatchBreakdown;
  reasons: string[];
  aiSummary: string;
}

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'the', 'with', 'in', 'on', 'at', 'near', 'for', 'of',
  'to', 'from', 'by', 'is', 'was', 'are', 'it', 'my', 'this', 'that',
  'left', 'found', 'lost', 'item', 'missing', 'near', 'beside',
]);

function tokenize(text: string | undefined): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

function cosineSimilarity(tokensA: string[], tokensB: string[]): number {
  const freqA = new Map<string, number>();
  const freqB = new Map<string, number>();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) ?? 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) ?? 0) + 1);

  const vocab = new Set([...freqA.keys(), ...freqB.keys()]);
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const word of vocab) {
    const va = freqA.get(word) ?? 0;
    const vb = freqB.get(word) ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function computeTextSimilarity(a: string, b: string): number {
  const tokensA = tokenize(a);
  const tokensB = tokenize(b);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const setA = new Set(tokensA);
  const setB = new Set(tokensB);

  let fuzzyMatches = 0;
  for (const ta of setA) {
    for (const tb of setB) {
      if (ta === tb || (ta.length >= 4 && tb.length >= 4 && levenshtein(ta, tb) <= 1)) {
        fuzzyMatches += 1;
        break;
      }
    }
  }

  const unionSize = setA.size + setB.size - fuzzyMatches;
  const jaccard = unionSize > 0 ? fuzzyMatches / unionSize : 0;
  const cosine = cosineSimilarity(tokensA, tokensB);
  return Math.min(100, Math.round((jaccard * 0.45 + cosine * 0.55) * 125));
}

function computeCategoryScore(catA: string, catB: string): number {
  if (catA.toLowerCase() === catB.toLowerCase()) return 100;
  if (
    (catA === 'Electronics' && catB === 'Academic Gear') ||
    (catB === 'Electronics' && catA === 'Academic Gear')
  ) {
    return 55;
  }
  return 15;
}

function computeLocationScore(lost: ItemReport, found: ItemReport): number {
  if (lost.building.trim().toLowerCase() === found.building.trim().toLowerCase()) {
    const detailSim = computeTextSimilarity(lost.location, found.location);
    return Math.max(82, Math.min(100, 75 + Math.round(detailSim / 4)));
  }
  return computeTextSimilarity(lost.location, found.location);
}

function computeDateScore(lostDateStr: string, foundDateStr: string): number {
  const lostMs = Date.parse(lostDateStr);
  const foundMs = Date.parse(foundDateStr);
  if (Number.isNaN(lostMs) || Number.isNaN(foundMs)) return 50;

  const daysDiff = Math.round((foundMs - lostMs) / (1000 * 60 * 60 * 24));
  if (daysDiff === 0) return 100;
  if (daysDiff > 0 && daysDiff <= 2) return 92;
  if (daysDiff > 2 && daysDiff <= 7) return 78;
  if (daysDiff < 0 && daysDiff >= -1) return 65;
  return Math.max(10, 80 - Math.abs(daysDiff) * 6);
}

export function evaluatePairAlgorithmically(
  lost: ItemReport,
  found: ItemReport
): AlgorithmicEvaluation {
  const nameScore = computeTextSimilarity(
    `${lost.title} ${lost.colorBrand}`,
    `${found.title} ${found.colorBrand}`
  );
  const descriptionScore = computeTextSimilarity(
    `${lost.description} ${lost.identifyingMarks}`,
    `${found.description} ${found.identifyingMarks}`
  );
  const categoryScore = computeCategoryScore(lost.category, found.category);
  const locationScore = computeLocationScore(lost, found);
  const dateScore = computeDateScore(lost.dateOccurred, found.dateOccurred);

  const similarityScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        nameScore * 0.28 +
          descriptionScore * 0.30 +
          categoryScore * 0.16 +
          locationScore * 0.16 +
          dateScore * 0.10
      )
    )
  );

  const reasons: string[] = [];
  if (categoryScore === 100) {
    reasons.push(`Same category: ${lost.category}.`);
  }
  if (nameScore >= 55) {
    reasons.push(`Item name and color/brand keywords match (${nameScore}%).`);
  }
  if (descriptionScore >= 45) {
    reasons.push(`Description and identifying marks share common words (${descriptionScore}%).`);
  }
  if (locationScore >= 80) {
    reasons.push(`Both items were reported in ${lost.building}.`);
  }
  if (dateScore >= 85) {
    reasons.push(`Dates are close together (${lost.dateOccurred} and ${found.dateOccurred}).`);
  }
  if (reasons.length === 0) {
    reasons.push('Low keyword overlap found across item details; please check manually.');
  }

  let aiSummary = `Match score is ${similarityScore}% based on item name, description, category, location, and date.`;
  if (similarityScore >= 85 && categoryScore === 100) {
    aiSummary = `Strong match (${similarityScore}%) for ${lost.category} item in ${lost.building}.`;
  }

  return {
    lostReportId: lost.id,
    foundReportId: found.id,
    similarityScore,
    breakdown: {
      nameScore,
      descriptionScore,
      categoryScore,
      locationScore,
      dateScore,
    },
    reasons,
    aiSummary,
  };
}
