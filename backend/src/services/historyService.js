import { Interview } from '../models/Interview.js';

export async function getUserInterviewHistory(userId, { status, category, limit = 50, page = 1 } = {}) {
  const query = { userId };
  if (status && ['in_progress', 'completed'].includes(status)) {
    query.status = status;
  }
  if (category && ['Technical', 'HR', 'Behavioural'].includes(category)) {
    query.category = category;
  }

  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const safePage = Math.max(1, Number(page) || 1);
  const skip = (safePage - 1) * safeLimit;

  const [interviews, total] = await Promise.all([
    Interview.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select('-questions.expectedKeyPoints'),
    Interview.countDocuments(query),
  ]);

  return {
    interviews,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

export async function getUserDashboardStats(userId) {
  const allInterviews = await Interview.find({ userId }).sort({ createdAt: 1 });
  const completed = allInterviews.filter((item) => item.status === 'completed');
  const inProgress = allInterviews.filter((item) => item.status === 'in_progress');

  const totalCompleted = completed.length;
  const averageScore =
    totalCompleted > 0
      ? Math.round(completed.reduce((sum, item) => sum + (item.overallScore || 0), 0) / totalCompleted)
      : 0;

  const bestScore =
    totalCompleted > 0 ? Math.max(...completed.map((item) => item.overallScore || 0)) : 0;

  const totalQuestionsAnswered = allInterviews.reduce(
    (sum, item) => sum + item.questions.filter((q) => Boolean(q.answer && q.answer.trim())).length,
    0
  );

  const paramKeys = [
    'technicalAccuracy',
    'communicationSkills',
    'problemSolvingAbility',
    'relevanceOfAnswer',
    'clarityAndStructure',
  ];

  const parameterAverages = {};
  for (const key of paramKeys) {
    if (totalCompleted === 0) {
      parameterAverages[key] = 0;
    } else {
      const sum = completed.reduce(
        (acc, item) => acc + (item.evaluationSummary?.parameterAverages?.[key] || 0),
        0
      );
      parameterAverages[key] = Math.round(sum / totalCompleted);
    }
  }

  const performanceTrend = completed.slice(-12).map((item, idx) => ({
    id: item._id,
    label: `#${idx + 1}`,
    date: item.completedAt || item.createdAt,
    title: item.title,
    role: item.role,
    category: item.category,
    score: item.overallScore || 0,
  }));

  const categoryBreakdown = ['Technical', 'HR', 'Behavioural'].map((cat) => {
    const items = completed.filter((i) => i.category === cat);
    const avg =
      items.length > 0
        ? Math.round(items.reduce((sum, i) => sum + (i.overallScore || 0), 0) / items.length)
        : 0;
    return { category: cat, count: items.length, averageScore: avg };
  });

  const strengthCounts = new Map();
  const weaknessCounts = new Map();

  for (const session of completed) {
    for (const s of session.evaluationSummary?.strengths || []) {
      strengthCounts.set(s, (strengthCounts.get(s) || 0) + 1);
    }
    for (const w of session.evaluationSummary?.weaknesses || []) {
      weaknessCounts.set(w, (weaknessCounts.get(w) || 0) + 1);
    }
  }

  const topStrengths = [...strengthCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([text]) => text);

  const areasToImprove = [...weaknessCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([text]) => text);

  const recentInterviews = [...allInterviews].reverse().slice(0, 5);

  return {
    totalCompleted,
    inProgressCount: inProgress.length,
    averageScore,
    bestScore,
    totalQuestionsAnswered,
    parameterAverages,
    performanceTrend,
    categoryBreakdown,
    topStrengths,
    areasToImprove,
    recentInterviews,
  };
}

export async function compareInterviewSessions(userId, sessionIds = []) {
  const sessions = await Interview.find({
    _id: { $in: sessionIds },
    userId,
    status: 'completed',
  }).sort({ createdAt: 1 });

  return sessions.map((session) => ({
    id: session._id,
    title: session.title,
    role: session.role,
    experienceLevel: session.experienceLevel,
    category: session.category,
    programmingLanguage: session.programmingLanguage,
    overallScore: session.overallScore,
    totalQuestions: session.questions.length,
    parameterAverages: session.evaluationSummary?.parameterAverages || {},
    strengths: session.evaluationSummary?.strengths || [],
    weaknesses: session.evaluationSummary?.weaknesses || [],
    createdAt: session.createdAt,
    completedAt: session.completedAt,
  }));
}
