import { evaluateCandidateAnswer } from './aiService.js';

export async function evaluateQuestionResponse({
  question,
  answer,
  interview,
}) {
  const result = await evaluateCandidateAnswer({
    question,
    answer,
    role: interview.role,
    experienceLevel: interview.experienceLevel,
    category: interview.category,
    programmingLanguage: interview.programmingLanguage,
    preferredProvider: interview.aiProviderPreference,
  });

  return {
    ...result,
    evaluatedAt: new Date(),
  };
}

function uniqueTop(items, limit = 4) {
  const seen = new Set();
  const output = [];
  for (const raw of items) {
    const text = String(raw || '').trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      output.push(text);
    }
    if (output.length >= limit) break;
  }
  return output;
}

export function computeSessionSummary(questions = []) {
  const evaluated = questions.filter((q) => q.evaluation && q.evaluation.scores);
  if (evaluated.length === 0) {
    return {
      parameterAverages: {
        technicalAccuracy: 0,
        communicationSkills: 0,
        problemSolvingAbility: 0,
        relevanceOfAnswer: 0,
        clarityAndStructure: 0,
      },
      overallScore: 0,
      strengths: [],
      weaknesses: ['No questions were answered in this session.'],
      suggestions: ['Complete at least one question to receive detailed AI feedback.'],
      executiveSummary: 'This interview session ended before any answers were evaluated.',
    };
  }

  const keys = [
    'technicalAccuracy',
    'communicationSkills',
    'problemSolvingAbility',
    'relevanceOfAnswer',
    'clarityAndStructure',
  ];

  const parameterAverages = {};
  for (const key of keys) {
    const sum = evaluated.reduce((acc, q) => acc + (q.evaluation.scores[key] || 0), 0);
    parameterAverages[key] = Math.round(sum / evaluated.length);
  }

  const overallScore = Math.round(
    evaluated.reduce((acc, q) => acc + (q.evaluation.overallScore || 0), 0) / evaluated.length
  );

  const strengths = uniqueTop(evaluated.flatMap((q) => q.evaluation.strengths || []), 4);
  const weaknesses = uniqueTop(evaluated.flatMap((q) => q.evaluation.weaknesses || []), 4);
  const suggestions = uniqueTop(evaluated.flatMap((q) => q.evaluation.suggestions || []), 4);

  const bestParam = keys.reduce((a, b) => (parameterAverages[a] >= parameterAverages[b] ? a : b));
  const lowestParam = keys.reduce((a, b) => (parameterAverages[a] <= parameterAverages[b] ? a : b));

  const readableLabels = {
    technicalAccuracy: 'Technical Accuracy',
    communicationSkills: 'Communication Skills',
    problemSolvingAbility: 'Problem-Solving Ability',
    relevanceOfAnswer: 'Relevance of Answer',
    clarityAndStructure: 'Clarity and Structure',
  };

  const performanceBand =
    overallScore >= 85
      ? 'strong interview readiness'
      : overallScore >= 70
      ? 'solid foundational readiness with room to sharpen depth'
      : overallScore >= 50
      ? 'developing readiness that will benefit from structured practice'
      : 'early-stage readiness requiring deeper examples and structure';

  const executiveSummary = `Across ${evaluated.length} evaluated question${
    evaluated.length > 1 ? 's' : ''
  }, you achieved an overall score of ${overallScore}/100, indicating ${performanceBand}. Your strongest dimension was ${
    readableLabels[bestParam]
  } (${parameterAverages[bestParam]}/100), while ${
    readableLabels[lowestParam]
  } (${parameterAverages[lowestParam]}/100) represents your highest-leverage area for improvement.`;

  return {
    parameterAverages,
    overallScore,
    strengths,
    weaknesses,
    suggestions,
    executiveSummary,
  };
}
