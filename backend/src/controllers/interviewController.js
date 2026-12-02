import { Interview } from '../models/Interview.js';
import { generateInterviewQuestion } from '../services/aiService.js';
import { evaluateQuestionResponse, computeSessionSummary } from '../services/evaluationService.js';
import {
  getUserInterviewHistory,
  getUserDashboardStats,
  compareInterviewSessions,
} from '../services/historyService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function createInterview(req, res, next) {
  try {
    const {
      role,
      experienceLevel,
      category,
      programmingLanguage = 'General',
      totalQuestions = 5,
      timePerQuestionSeconds = 180,
      aiProviderPreference = 'auto',
    } = req.body;

    const firstQuestion = await generateInterviewQuestion({
      role,
      experienceLevel,
      category,
      programmingLanguage,
      previousQuestions: [],
      requestFollowUp: false,
      preferredProvider: aiProviderPreference,
    });

    const interview = await Interview.create({
      userId: req.user._id,
      title: `${role} • ${experienceLevel} (${category})`,
      role,
      experienceLevel,
      category,
      programmingLanguage,
      totalQuestions: Number(totalQuestions),
      timePerQuestionSeconds: Number(timePerQuestionSeconds),
      aiProviderPreference,
      status: 'in_progress',
      currentQuestionIndex: 0,
      questions: [
        {
          questionNumber: 1,
          ...firstQuestion,
        },
      ],
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Interview session initialized',
      data: { interview },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getInterviewById(req, res, next) {
  try {
    const interview = await Interview.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!interview) {
      throw new AppError('Interview session not found.', 404);
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Interview session retrieved',
      data: { interview },
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitAnswer(req, res, next) {
  try {
    const { questionNumber, answer = '', timeSpentSeconds = 0, requestFollowUp = false } = req.body;

    const interview = await Interview.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!interview) {
      throw new AppError('Interview session not found.', 404);
    }

    if (interview.status === 'completed') {
      throw new AppError('This interview session is already completed.', 400);
    }

    const qIndex = interview.questions.findIndex(
      (q) => q.questionNumber === Number(questionNumber)
    );
    if (qIndex === -1) {
      throw new AppError(`Question #${questionNumber} not found in this interview.`, 404);
    }

    const currentQuestion = interview.questions[qIndex];
    currentQuestion.answer = String(answer);
    currentQuestion.timeSpentSeconds = Math.max(0, Number(timeSpentSeconds) || 0);
    currentQuestion.answeredAt = new Date();

    const evaluation = await evaluateQuestionResponse({
      question: currentQuestion,
      answer: currentQuestion.answer,
      interview,
    });
    currentQuestion.evaluation = evaluation;

    let nextQuestion = null;
    const hasMoreQuestions = interview.questions.length < interview.totalQuestions;

    if (hasMoreQuestions) {
      const shouldAskFollowUp = Boolean(requestFollowUp) && currentQuestion.answer.trim().length > 15;
      const generated = await generateInterviewQuestion({
        role: interview.role,
        experienceLevel: interview.experienceLevel,
        category: interview.category,
        programmingLanguage: interview.programmingLanguage,
        previousQuestions: interview.questions,
        lastQuestion: currentQuestion,
        lastAnswer: currentQuestion.answer,
        requestFollowUp: shouldAskFollowUp,
        preferredProvider: interview.aiProviderPreference,
      });

      nextQuestion = {
        questionNumber: interview.questions.length + 1,
        ...generated,
      };
      interview.questions.push(nextQuestion);
      interview.currentQuestionIndex = interview.questions.length - 1;
    } else {
      const summary = computeSessionSummary(interview.questions);
      interview.evaluationSummary = summary;
      interview.overallScore = summary.overallScore;
      interview.status = 'completed';
      interview.completedAt = new Date();
    }

    await interview.save();

    return sendSuccess(res, {
      statusCode: 200,
      message: nextQuestion
        ? 'Answer evaluated and next question generated'
        : 'Final answer evaluated and interview completed',
      data: {
        interview,
        evaluatedQuestion: currentQuestion,
        nextQuestion,
        isCompleted: interview.status === 'completed',
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function completeInterview(req, res, next) {
  try {
    const interview = await Interview.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!interview) {
      throw new AppError('Interview session not found.', 404);
    }

    if (interview.status !== 'completed') {
      const summary = computeSessionSummary(interview.questions);
      interview.evaluationSummary = summary;
      interview.overallScore = summary.overallScore;
      interview.status = 'completed';
      interview.completedAt = new Date();
      await interview.save();
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Interview finalized successfully',
      data: { interview },
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteInterview(req, res, next) {
  try {
    const deleted = await Interview.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      throw new AppError('Interview session not found.', 404);
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Interview session deleted',
    });
  } catch (error) {
    return next(error);
  }
}

export async function listHistory(req, res, next) {
  try {
    const { status, category, limit, page } = req.query;
    const result = await getUserInterviewHistory(req.user._id, {
      status,
      category,
      limit,
      page,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Interview history retrieved',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getDashboard(req, res, next) {
  try {
    const stats = await getUserDashboardStats(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Dashboard metrics retrieved',
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
}

export async function compareSessions(req, res, next) {
  try {
    const rawIds = req.query.ids || '';
    const ids = String(rawIds)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (ids.length < 2 || ids.length > 4) {
      throw new AppError('Please provide between 2 and 4 completed session IDs to compare.', 400);
    }

    const comparison = await compareInterviewSessions(req.user._id, ids);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Session comparison retrieved',
      data: { sessions: comparison },
    });
  } catch (error) {
    return next(error);
  }
}
