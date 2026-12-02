import mongoose from 'mongoose';

const parameterScoresSchema = new mongoose.Schema(
  {
    technicalAccuracy: { type: Number, min: 0, max: 100, default: 0 },
    communicationSkills: { type: Number, min: 0, max: 100, default: 0 },
    problemSolvingAbility: { type: Number, min: 0, max: 100, default: 0 },
    relevanceOfAnswer: { type: Number, min: 0, max: 100, default: 0 },
    clarityAndStructure: { type: Number, min: 0, max: 100, default: 0 },
  },
  { _id: false }
);

const questionEvaluationSchema = new mongoose.Schema(
  {
    scores: { type: parameterScoresSchema, default: () => ({}) },
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    suggestions: { type: [String], default: [] },
    improvedSampleAnswer: { type: String, default: '' },
    evaluatedAt: { type: Date },
    aiProvider: { type: String, default: 'auto' },
  },
  { _id: false }
);

const questionItemSchema = new mongoose.Schema(
  {
    questionNumber: { type: Number, required: true },
    prompt: { type: String, required: true, trim: true },
    topic: { type: String, trim: true, default: 'Core Concepts' },
    isFollowUp: { type: Boolean, default: false },
    parentQuestionNumber: { type: Number, default: null },
    hints: { type: [String], default: [] },
    expectedKeyPoints: { type: [String], default: [] },
    aiProvider: { type: String, default: 'auto' },
    answer: { type: String, default: '' },
    timeSpentSeconds: { type: Number, min: 0, default: 0 },
    answeredAt: { type: Date },
    evaluation: { type: questionEvaluationSchema, default: null },
  },
  { _id: false }
);

const evaluationSummarySchema = new mongoose.Schema(
  {
    parameterAverages: { type: parameterScoresSchema, default: () => ({}) },
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    suggestions: { type: [String], default: [] },
    executiveSummary: { type: String, default: '' },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      maxlength: 100,
    },
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
    },
    category: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioural'],
      required: true,
    },
    programmingLanguage: {
      type: String,
      trim: true,
      default: 'General',
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
      max: 15,
    },
    timePerQuestionSeconds: {
      type: Number,
      min: 0,
      max: 1800,
      default: 180,
    },
    aiProviderPreference: {
      type: String,
      enum: ['auto', 'openai', 'mistral'],
      default: 'auto',
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
      index: true,
    },
    currentQuestionIndex: {
      type: Number,
      default: 0,
      min: 0,
    },
    questions: {
      type: [questionItemSchema],
      default: [],
    },
    evaluationSummary: {
      type: evaluationSummarySchema,
      default: null,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

interviewSchema.index({ userId: 1, createdAt: -1 });

export const Interview = mongoose.model('Interview', interviewSchema);
