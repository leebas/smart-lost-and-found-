import { GoogleGenAI, Type } from '@google/genai';
import type { ItemReport, MatchBreakdown } from '../src/types';

export interface AiCandidateEvaluation {
  lostReportId: string;
  foundReportId: string;
  similarityScore: number;
  breakdown: MatchBreakdown;
  reasons: string[];
  aiSummary: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured in environment secrets. Please set GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function evaluateMatchesWithGemini(
  targetReport: ItemReport,
  candidates: ItemReport[]
): Promise<AiCandidateEvaluation[]> {
  if (candidates.length === 0) {
    return [];
  }

  const ai = getGeminiClient();

  const targetSummary = {
    id: targetReport.id,
    type: targetReport.type,
    title: targetReport.title,
    description: targetReport.description,
    category: targetReport.category,
    location: targetReport.location,
    building: targetReport.building,
    dateOccurred: targetReport.dateOccurred,
    colorBrand: targetReport.colorBrand,
    identifyingMarks: targetReport.identifyingMarks,
  };

  const candidateSummaries = candidates.map((c) => ({
    id: c.id,
    type: c.type,
    title: c.title,
    description: c.description,
    category: c.category,
    location: c.location,
    building: c.building,
    dateOccurred: c.dateOccurred,
    colorBrand: c.colorBrand,
    identifyingMarks: c.identifyingMarks,
  }));

  const prompt = `You are an expert Lost & Found AI Matching Engine.
Compare the TARGET ${targetReport.type.toUpperCase()} ITEM against each CANDIDATE ${
    targetReport.type === 'lost' ? 'FOUND' : 'LOST'
  } ITEM.

Evaluate every candidate along five explicit dimensions (0 to 100 integers):
1. nameScore: Similarity of item names, brands, and models.
2. descriptionScore: Semantic overlap in physical details, color, material, and identifying marks.
3. categoryScore: Exact category match (100) vs related category (40-70) vs unrelated (0-20).
4. locationScore: Building/room/campus zone proximity.
5. dateScore: Temporal plausibility (found on or shortly after lost date = 90-100; wide gap or found weeks before lost = lower score).

Compute an overall weighted similarityScore (0 to 100 integer).
Only return candidates with similarityScore >= 35 (or if none reach 35, return the top 1 candidate with its true low score so the user sees the evaluation).
For each returned candidate, provide 2 to 4 concise, factual matching reasons and a 1-sentence aiSummary.

TARGET ITEM:
${JSON.stringify(targetSummary, null, 2)}

CANDIDATE ITEMS:
${JSON.stringify(candidateSummaries, null, 2)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You perform objective, deterministic Lost and Found entity resolution. Output strictly valid JSON matching the schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            candidateId: {
              type: Type.STRING,
              description: 'The id of the candidate report being compared.',
            },
            similarityScore: {
              type: Type.INTEGER,
              description: 'Overall match percentage from 0 to 100.',
            },
            breakdown: {
              type: Type.OBJECT,
              properties: {
                nameScore: { type: Type.INTEGER },
                descriptionScore: { type: Type.INTEGER },
                categoryScore: { type: Type.INTEGER },
                locationScore: { type: Type.INTEGER },
                dateScore: { type: Type.INTEGER },
              },
            },
            reasons: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific factual comparison reasons.',
            },
            aiSummary: {
              type: Type.STRING,
              description: 'Concise 1-sentence justification of the match score.',
            },
          },
        },
      },
    },
  });

  const rawText = (response.text ?? '[]').trim();
  let parsed: Array<{
    candidateId: string;
    similarityScore: number;
    breakdown?: Partial<MatchBreakdown>;
    reasons?: string[];
    aiSummary?: string;
  }> = [];

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Gemini returned malformed JSON during AI matching.');
  }

  const validCandidateIds = new Set(candidates.map((c) => c.id));
  const clamp = (n: unknown) =>
    Math.max(0, Math.min(100, Math.round(typeof n === 'number' ? n : 0)));

  return parsed
    .filter((item) => item && validCandidateIds.has(item.candidateId))
    .map((item) => {
      const lostReportId =
        targetReport.type === 'lost' ? targetReport.id : item.candidateId;
      const foundReportId =
        targetReport.type === 'found' ? targetReport.id : item.candidateId;
      return {
        lostReportId,
        foundReportId,
        similarityScore: clamp(item.similarityScore),
        breakdown: {
          nameScore: clamp(item.breakdown?.nameScore),
          descriptionScore: clamp(item.breakdown?.descriptionScore),
          categoryScore: clamp(item.breakdown?.categoryScore),
          locationScore: clamp(item.breakdown?.locationScore),
          dateScore: clamp(item.breakdown?.dateScore),
        },
        reasons:
          Array.isArray(item.reasons) && item.reasons.length > 0
            ? item.reasons.slice(0, 4)
            : ['Semantic comparison completed across item attributes.'],
        aiSummary:
          item.aiSummary ||
          'Evaluated across item title, description, category, location, and date.',
      };
    })
    .sort((a, b) => b.similarityScore - a.similarityScore);
}
