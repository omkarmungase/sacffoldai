import { env } from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';

const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const MISTRAL_ENDPOINT = 'https://api.mistral.ai/v1/chat/completions';

function extractJSON(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty AI response');
  }

  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('No JSON object found in AI response');
  }

  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

async function callChatCompletion({ url, apiKey, model, messages, temperature = 0.7 }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.aiTimeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`Provider HTTP ${response.status}: ${errorText.slice(0, 240)}`);
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Provider returned an empty message');
    }

    return extractJSON(content);
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`AI request timed out after ${env.aiTimeoutMs}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function resolveProviderOrder(preferredProvider = 'auto') {
  const providers = [];
  const hasOpenAI = Boolean(env.openAiApiKey && env.openAiApiKey.trim());
  const hasMistral = Boolean(env.mistralApiKey && env.mistralApiKey.trim());

  if (preferredProvider === 'openai') {
    if (hasOpenAI) providers.push('openai');
    if (hasMistral) providers.push('mistral');
  } else if (preferredProvider === 'mistral') {
    if (hasMistral) providers.push('mistral');
    if (hasOpenAI) providers.push('openai');
  } else {
    if (hasOpenAI) providers.push('openai');
    if (hasMistral) providers.push('mistral');
  }

  return providers;
}

async function executeWithProviders({ preferredProvider, messages, temperature = 0.7 }) {
  const order = resolveProviderOrder(preferredProvider);
  const errors = [];

  for (const provider of order) {
    try {
      if (provider === 'openai') {
        const result = await callChatCompletion({
          url: OPENAI_ENDPOINT,
          apiKey: env.openAiApiKey,
          model: env.openAiModel,
          messages,
          temperature,
        });
        return { provider: 'openai', data: result };
      }

      if (provider === 'mistral') {
        const result = await callChatCompletion({
          url: MISTRAL_ENDPOINT,
          apiKey: env.mistralApiKey,
          model: env.mistralModel,
          messages,
          temperature,
        });
        return { provider: 'mistral', data: result };
      }
    } catch (err) {
      errors.push(`${provider}: ${err.message}`);
    }
  }

  if (env.aiDemoFallback) {
    return { provider: 'demo-fallback', data: null, errors };
  }

  throw new AppError(
    order.length === 0
      ? 'No AI API keys configured. Set OPENAI_API_KEY or MISTRAL_API_KEY in backend/.env.'
      : `AI providers failed: ${errors.join(' | ')}`,
    502
  );
}

function normalizeText(text = '') {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

function isTooSimilar(candidatePrompt, previousPrompts = []) {
  const normCandidate = normalizeText(candidatePrompt);
  if (!normCandidate) return true;

  const candidateWords = new Set(normCandidate.split(' ').filter((w) => w.length > 3));
  return previousPrompts.some((prev) => {
    const normPrev = normalizeText(prev);
    if (normPrev === normCandidate) return true;
    const prevWords = new Set(normPrev.split(' ').filter((w) => w.length > 3));
    if (candidateWords.size === 0 || prevWords.size === 0) return false;
    let overlap = 0;
    for (const word of candidateWords) {
      if (prevWords.has(word)) overlap += 1;
    }
    const jaccard = overlap / (candidateWords.size + prevWords.size - overlap);
    return jaccard > 0.72;
  });
}

function buildDemoQuestion({
  role,
  experienceLevel,
  category,
  programmingLanguage,
  previousQuestions = [],
  lastQuestion = null,
  lastAnswer = '',
  requestFollowUp = false,
}) {
  const langLabel =
    programmingLanguage && programmingLanguage !== 'General' ? programmingLanguage : 'your primary stack';
  const askedPrompts = previousQuestions.map((q) => q.prompt);

  if (requestFollowUp && lastQuestion && lastAnswer.trim().length > 15) {
    const snippet = lastAnswer.trim().slice(0, 90).replace(/\s+/g, ' ');
    const followUpPrompt =
      category === 'Technical'
        ? `Follow-up on "${lastQuestion.topic}": You mentioned "${snippet}...". How would your approach change under high concurrency or failure scenarios, and what trade-offs would you accept?`
        : `Follow-up on "${lastQuestion.topic}": Reflecting on the situation you shared ("${snippet}..."), what measurable outcome did you achieve and what would you do differently next time?`;

    if (!isTooSimilar(followUpPrompt, askedPrompts)) {
      return {
        prompt: followUpPrompt,
        topic: `${lastQuestion.topic} (Follow-up)`,
        isFollowUp: true,
        parentQuestionNumber: lastQuestion.questionNumber,
        hints: [
          'Address edge cases, bottlenecks, or stakeholder impact directly.',
          'Quantify trade-offs or results where possible.',
        ],
        expectedKeyPoints: [
          'Direct continuation of previous answer',
          'Awareness of edge cases or trade-offs',
          'Concrete metrics or mitigation steps',
        ],
        aiProvider: 'demo-fallback',
      };
    }
  }

  const banks = {
    Technical: [
      {
        topic: 'Core Architecture & Data Flow',
        prompt: `For a ${experienceLevel} ${role} role using ${langLabel}, how do you design state and data flow across components or services to keep latency low and code maintainable?`,
        hints: [
          'Discuss separation of concerns, caching, or state ownership.',
          'Compare two concrete approaches and explain when you choose each.',
        ],
        expectedKeyPoints: ['Clear data flow', 'Trade-off analysis', 'Maintainability', 'Performance'],
      },
      {
        topic: 'Debugging & Performance Optimization',
        prompt: `Walk me through how you would diagnose and fix a production performance bottleneck or memory leak in a ${langLabel} application for a ${role} team.`,
        hints: [
          'Start with observability: profiling, logs, and metrics before changing code.',
          'Mention how you verify the fix without introducing regressions.',
        ],
        expectedKeyPoints: ['Profiling methodology', 'Root-cause isolation', 'Verification & monitoring'],
      },
      {
        topic: 'Error Handling & Resilience',
        prompt: `In ${langLabel}, how do you structure error handling, input validation, and retry or timeout strategies when integrating unreliable external APIs?`,
        hints: [
          'Differentiate transient vs. permanent failures.',
          'Mention timeouts, backoff, and user-facing fallbacks.',
        ],
        expectedKeyPoints: ['Timeouts & retries', 'Graceful degradation', 'Validation boundaries'],
      },
      {
        topic: 'Testing & Code Quality',
        prompt: `What testing strategy (unit, integration, and end-to-end) do you apply as a ${experienceLevel} ${role}, and how do you decide what to mock versus test against real dependencies?`,
        hints: [
          'Balance speed, confidence, and maintenance cost (testing pyramid).',
          'Include CI automation and edge-case coverage.',
        ],
        expectedKeyPoints: ['Testing pyramid', 'Mocking boundaries', 'Deterministic CI checks'],
      },
      {
        topic: 'Security & Scalability',
        prompt: `When building a feature from scratch as a ${role}, what security vulnerabilities and scaling limits do you check for before shipping to production?`,
        hints: [
          'Cover auth/authz, injection/validation, secrets handling, and rate limiting.',
          'Mention horizontal scaling or database indexing.',
        ],
        expectedKeyPoints: ['Authentication/authorization', 'Input sanitization', 'Database/caching scale'],
      },
      {
        topic: 'Concurrency & Asynchronous Execution',
        prompt: `Explain how concurrency or asynchronous execution works in ${langLabel}, and describe a bug that commonly happens when async operations are handled poorly.`,
        hints: [
          'Discuss race conditions, deadlocks, or unhandled rejections.',
          'Give a real fix pattern.',
        ],
        expectedKeyPoints: ['Execution model', 'Race condition awareness', 'Safe coordination pattern'],
      },
    ],
    HR: [
      {
        topic: 'Motivation & Role Alignment',
        prompt: `What draws you specifically to a ${experienceLevel} ${role} position right now, and how do your recent projects prepare you for the expectations of this role?`,
        hints: [
          'Connect specific skills to the responsibilities of the role.',
          'Show genuine curiosity about growth and impact.',
        ],
        expectedKeyPoints: ['Clear career narrative', 'Relevant experience', 'Role alignment'],
      },
      {
        topic: 'Strengths & Growth Mindset',
        prompt: `What is your strongest engineering or collaboration habit, and what is one skill you are actively working to strengthen over the next six months?`,
        hints: [
          'Back your strength with a brief real example.',
          'Frame your growth area with concrete steps you are taking.',
        ],
        expectedKeyPoints: ['Self-awareness', 'Evidence-backed strength', 'Actionable growth plan'],
      },
      {
        topic: 'Handling Feedback & Pressure',
        prompt: `Tell me about a time you received critical feedback on your work or faced a tight deadline. How did you respond and what changed afterward?`,
        hints: [
          'Demonstrate composure, ownership, and adaptability.',
          'Highlight the positive outcome of acting on the feedback.',
        ],
        expectedKeyPoints: ['Receptiveness to feedback', 'Constructive action', 'Measurable improvement'],
      },
      {
        topic: 'Prioritization & Ownership',
        prompt: `Imagine you are assigned two urgent tasks for a ${role} sprint with overlapping deadlines. How do you prioritize, communicate with stakeholders, and deliver reliably?`,
        hints: [
          'Explain how you assess impact vs. urgency.',
          'Emphasize proactive communication before deadlines slip.',
        ],
        expectedKeyPoints: ['Impact assessment', 'Stakeholder communication', 'Delivery discipline'],
      },
      {
        topic: 'Team Culture & Values',
        prompt: `What kind of engineering or team environment helps you do your best work, and how do you contribute to making a team supportive and high-performing?`,
        hints: [
          'Balance what you value with how you actively help teammates.',
        ],
        expectedKeyPoints: ['Collaboration values', 'Psychological safety', 'Proactive contribution'],
      },
    ],
    Behavioural: [
      {
        topic: 'Conflict Resolution (STAR)',
        prompt: `Describe a time you disagreed with a teammate or technical lead on an implementation approach for a ${role} project. How did you resolve it?`,
        hints: [
          'Use STAR: Situation, Task, Action, Result.',
          'Focus on data, empathy, and shared goals rather than ego.',
        ],
        expectedKeyPoints: ['STAR structure', 'Objective trade-off discussion', 'Positive resolution'],
      },
      {
        topic: 'Debugging Under Uncertainty (STAR)',
        prompt: `Tell me about a complex problem you had to solve with incomplete information. How did you break it down and bring it to a resolution?`,
        hints: [
          'Show how you formed hypotheses and gathered facts quickly.',
        ],
        expectedKeyPoints: ['Problem decomposition', 'Initiative', 'Clear outcome'],
      },
      {
        topic: 'Ownership & Mistake Recovery (STAR)',
        prompt: `Share a situation where something you built or shipped caused an unexpected issue. How did you take ownership and prevent it from happening again?`,
        hints: [
          'Own the mistake candidly without blaming others.',
          'Explain the systemic safeguard you put in place afterward.',
        ],
        expectedKeyPoints: ['Accountability', 'Incident response', 'Long-term prevention'],
      },
      {
        topic: 'Cross-Functional Collaboration (STAR)',
        prompt: `Give an example of working closely with non-technical stakeholders or another team to deliver a feature. How did you align expectations?`,
        hints: [
          'Highlight translating technical constraints into business impact.',
        ],
        expectedKeyPoints: ['Clear communication', 'Expectation management', 'Delivered outcome'],
      },
      {
        topic: 'Leadership & Mentoring (STAR)',
        prompt: `Tell me about a time you stepped up to unblock a teammate or improve a process without being explicitly asked.`,
        hints: [
          'Show initiative and the ripple effect on the team.',
        ],
        expectedKeyPoints: ['Initiative', 'Team enablement', 'Tangible impact'],
      },
    ],
  };

  const pool = banks[category] || banks.Technical;
  const freshItem =
    pool.find((item) => !isTooSimilar(item.prompt, askedPrompts)) ||
    {
      topic: `${category} Deep Dive #${previousQuestions.length + 1}`,
      prompt: `As a ${experienceLevel} ${role}, walk through a recent ${category.toLowerCase()} challenge involving ${langLabel}—covering your approach, key decisions, and lessons learned.`,
      hints: ['Structure your response into context, action, and outcome.'],
      expectedKeyPoints: ['Context clarity', 'Decision rationale', 'Outcome & reflection'],
    };

  return {
    ...freshItem,
    isFollowUp: false,
    parentQuestionNumber: null,
    aiProvider: 'demo-fallback',
  };
}

export async function generateInterviewQuestion({
  role,
  experienceLevel,
  category,
  programmingLanguage,
  previousQuestions = [],
  lastQuestion = null,
  lastAnswer = '',
  requestFollowUp = false,
  preferredProvider = 'auto',
}) {
  const askedList = previousQuestions
    .map((q, idx) => `${idx + 1}. [${q.topic}] ${q.prompt}`)
    .join('\n');

  const followUpInstruction =
    requestFollowUp && lastQuestion && lastAnswer
      ? `Generate a targeted FOLLOW-UP question directly building on the candidate's last answer.\nLast Question: "${lastQuestion.prompt}"\nCandidate Answer: "${lastAnswer}"\nSet "isFollowUp": true.`
      : `Generate a fresh, non-repetitive ${category} interview question. Set "isFollowUp": false.`;

  const systemPrompt = `You are a senior technical and behavioural interviewer for ScaffoldAI (Interview-IQ).
Return ONLY valid JSON with this exact schema:
{
  "prompt": "string (the interview question)",
  "topic": "string (2-5 word topic label)",
  "isFollowUp": boolean,
  "hints": ["string", "string"],
  "expectedKeyPoints": ["string", "string", "string"]
}
Rules:
- Tailor complexity strictly to ${experienceLevel} level for a ${role} candidate.
- Category is ${category}; primary language/stack focus is ${programmingLanguage || 'General'}.
- Never repeat or paraphrase any previously asked question.`;

  const userPrompt = `Interview Context:
- Role: ${role}
- Experience Level: ${experienceLevel}
- Category: ${category}
- Programming Language: ${programmingLanguage || 'General'}
- Questions Already Asked:
${askedList || 'None yet (this is the first question).'}

Task:
${followUpInstruction}`;

  const { provider, data } = await executeWithProviders({
    preferredProvider,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.75,
  });

  if (data && data.prompt && !isTooSimilar(data.prompt, previousQuestions.map((q) => q.prompt))) {
    return {
      prompt: String(data.prompt).trim(),
      topic: String(data.topic || `${category} Assessment`).trim(),
      isFollowUp: Boolean(data.isFollowUp),
      parentQuestionNumber:
        data.isFollowUp && lastQuestion ? lastQuestion.questionNumber : null,
      hints: Array.isArray(data.hints) ? data.hints.slice(0, 3).map(String) : [],
      expectedKeyPoints: Array.isArray(data.expectedKeyPoints)
        ? data.expectedKeyPoints.slice(0, 5).map(String)
        : [],
      aiProvider: provider,
    };
  }

  return buildDemoQuestion({
    role,
    experienceLevel,
    category,
    programmingLanguage,
    previousQuestions,
    lastQuestion,
    lastAnswer,
    requestFollowUp,
  });
}

function clampScore(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function buildDemoEvaluation({ question, answer, role, experienceLevel, category }) {
  const trimmed = (answer || '').trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  if (!trimmed || wordCount < 4) {
    return {
      scores: {
        technicalAccuracy: 15,
        communicationSkills: 20,
        problemSolvingAbility: 15,
        relevanceOfAnswer: 20,
        clarityAndStructure: 18,
      },
      overallScore: 18,
      strengths: ['Attempted to engage with the prompt within the session flow.'],
      weaknesses: [
        'Response was too brief to evaluate technical depth or problem-solving approach.',
        'Missing concrete examples, trade-offs, or structured explanation.',
      ],
      suggestions: [
        'Aim for 3–5 structured sentences covering context, core reasoning, and trade-offs.',
        'Include a concrete example or implementation detail relevant to the role.',
      ],
      improvedSampleAnswer: `In a ${experienceLevel} ${role} context, a strong answer to "${question.prompt}" starts by defining the core goal, explaining the chosen mechanism or pattern step by step, calling out edge cases or trade-offs, and concluding with how you validate correctness or impact.`,
      aiProvider: 'demo-fallback',
    };
  }

  const lower = trimmed.toLowerCase();
  const keyPoints = question.expectedKeyPoints || [];
  const matchedKeywords = keyPoints.filter((kp) =>
    kp
      .toLowerCase()
      .split(/\s+/)
      .some((token) => token.length > 3 && lower.includes(token))
  ).length;

  const hasStructure =
    /\b(first|second|finally|because|therefore|however|trade-off|example|result|step)\b/i.test(
      trimmed
    ) || trimmed.includes('\n');
  const hasTechnicalDepth =
    /\b(latency|complexity|cache|async|promise|index|database|api|test|security|state|scale|error|timeout|memory|architecture|star|metric)\b/i.test(
      trimmed
    );

  const lengthBoost = Math.min(26, Math.floor(wordCount / 3));
  const keywordBoost = matchedKeywords * 7;
  const structureBoost = hasStructure ? 12 : 3;
  const techBoost = hasTechnicalDepth ? 14 : 4;

  const scores = {
    technicalAccuracy: clampScore(48 + techBoost + keywordBoost + Math.min(14, lengthBoost / 2)),
    communicationSkills: clampScore(54 + lengthBoost + (hasStructure ? 10 : 0)),
    problemSolvingAbility: clampScore(48 + techBoost + keywordBoost + (hasStructure ? 8 : 0)),
    relevanceOfAnswer: clampScore(56 + keywordBoost + Math.min(20, lengthBoost)),
    clarityAndStructure: clampScore(50 + structureBoost + Math.min(18, lengthBoost / 1.5)),
  };

  const overallScore = Math.round(
    (scores.technicalAccuracy +
      scores.communicationSkills +
      scores.problemSolvingAbility +
      scores.relevanceOfAnswer +
      scores.clarityAndStructure) /
      5
  );

  const strengths = [];
  if (scores.relevanceOfAnswer >= 72) strengths.push('Directly addresses the core question without drifting off-topic.');
  if (hasStructure) strengths.push('Uses logical transitions and clear structure to guide the interviewer.');
  if (hasTechnicalDepth) strengths.push(`Demonstrates practical ${category.toLowerCase()} vocabulary appropriate for a ${role}.`);
  if (strengths.length === 0) strengths.push('Provides a coherent baseline explanation with clear intent.');

  const weaknesses = [];
  if (wordCount < 35) weaknesses.push('Answer is concise but could benefit from deeper elaboration and concrete examples.');
  if (!hasTechnicalDepth) weaknesses.push('Could incorporate more specific technical mechanisms, metrics, or edge cases.');
  if (!hasStructure) weaknesses.push('Adding explicit signposting (e.g., Context -> Approach -> Trade-offs) would boost clarity.');
  if (weaknesses.length === 0) weaknesses.push('Could quantify measurable impact or alternative trade-offs even more explicitly.');

  const suggestions = [
    'Use a structured framework (Problem -> Solution -> Trade-offs -> Validation) to maximize clarity.',
    'Reference a specific scenario, metric, or failure case to substantiate your reasoning.',
  ];

  const improvedSampleAnswer = `To address "${question.topic}" as a ${experienceLevel} ${role}: First, clarify the constraints and objective. Next, implement a modular solution—handling validation, timeouts, and observability from the start—and weigh the trade-offs between simplicity and scalability. For example, measuring baseline metrics before and after the change ensures the approach delivers verifiable impact without regressions.`;

  return {
    scores,
    overallScore,
    strengths,
    weaknesses,
    suggestions,
    improvedSampleAnswer,
    aiProvider: 'demo-fallback',
  };
}

export async function evaluateCandidateAnswer({
  question,
  answer,
  role,
  experienceLevel,
  category,
  programmingLanguage,
  preferredProvider = 'auto',
}) {
  const trimmedAnswer = (answer || '').trim();
  if (!trimmedAnswer || trimmedAnswer.split(/\s+/).length < 3) {
    return buildDemoEvaluation({ question, answer, role, experienceLevel, category });
  }

  const systemPrompt = `You are an expert interview evaluator for ScaffoldAI (Interview-IQ).
Evaluate the candidate's response strictly across 5 parameters on a 0-100 scale:
1. technicalAccuracy
2. communicationSkills
3. problemSolvingAbility
4. relevanceOfAnswer
5. clarityAndStructure

Return ONLY valid JSON matching this schema:
{
  "scores": {
    "technicalAccuracy": number,
    "communicationSkills": number,
    "problemSolvingAbility": number,
    "relevanceOfAnswer": number,
    "clarityAndStructure": number
  },
  "overallScore": number,
  "strengths": ["string", "string"],
  "weaknesses": ["string", "string"],
  "suggestions": ["string", "string"],
  "improvedSampleAnswer": "string (a well-structured, realistic model answer)"
}
Be constructive, specific to what the candidate actually wrote, and calibrated to ${experienceLevel} ${role} standards.`;

  const userPrompt = `Interview Context:
- Role: ${role}
- Experience Level: ${experienceLevel}
- Category: ${category}
- Language/Stack: ${programmingLanguage || 'General'}
- Question Topic: ${question.topic}
- Question: "${question.prompt}"
- Expected Key Points: ${(question.expectedKeyPoints || []).join(', ') || 'Clarity, accuracy, and structured reasoning'}

Candidate's Answer:
"""
${trimmedAnswer}
"""`;

  const { provider, data } = await executeWithProviders({
    preferredProvider,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.35,
  });

  if (data && data.scores) {
    const scores = {
      technicalAccuracy: clampScore(data.scores.technicalAccuracy),
      communicationSkills: clampScore(data.scores.communicationSkills),
      problemSolvingAbility: clampScore(data.scores.problemSolvingAbility),
      relevanceOfAnswer: clampScore(data.scores.relevanceOfAnswer),
      clarityAndStructure: clampScore(data.scores.clarityAndStructure),
    };

    const computedAvg = Math.round(
      (scores.technicalAccuracy +
        scores.communicationSkills +
        scores.problemSolvingAbility +
        scores.relevanceOfAnswer +
        scores.clarityAndStructure) /
        5
    );

    return {
      scores,
      overallScore: clampScore(data.overallScore ?? computedAvg) || computedAvg,
      strengths: Array.isArray(data.strengths) ? data.strengths.slice(0, 4).map(String) : [],
      weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses.slice(0, 4).map(String) : [],
      suggestions: Array.isArray(data.suggestions) ? data.suggestions.slice(0, 4).map(String) : [],
      improvedSampleAnswer: String(data.improvedSampleAnswer || '').trim(),
      aiProvider: provider,
    };
  }

  return buildDemoEvaluation({ question, answer, role, experienceLevel, category });
}
