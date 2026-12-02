import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-scaffoldai-unit-tests';
process.env.AI_DEMO_FALLBACK = 'true';

const { createApp } = await import('../src/app.js');

describe('ScaffoldAI (Interview-IQ) Backend API', () => {
  let mongoServer;
  let app;
  let authToken;
  let secondUserToken;
  let firstInterviewId;
  let secondInterviewId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('registers, logs in, and protects /api/auth/me', async () => {
    const unauth = await request(app).get('/api/auth/me');
    assert.equal(unauth.status, 401);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@scaffoldai.dev',
      password: 'Password123!',
      targetRole: 'Backend Developer',
      experienceLevel: 'Intermediate',
    });

    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.data.token);
    assert.equal(regRes.body.data.user.email, 'ada@scaffoldai.dev');
    assert.equal(regRes.body.data.user.passwordHash, undefined);

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Ada Duplicate',
      email: 'ada@scaffoldai.dev',
      password: 'Password123!',
    });
    assert.equal(dupRes.status, 409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'ada@scaffoldai.dev',
      password: 'Password123!',
    });
    assert.equal(loginRes.status, 200);
    authToken = loginRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.name, 'Ada Lovelace');
  });

  it('updates user profile and enforces authorization across users', async () => {
    const updateRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Ada Byron',
        profile: {
          headline: 'Senior Distributed Systems Candidate',
          preferredLanguages: ['JavaScript', 'Go'],
        },
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.user.name, 'Ada Byron');
    assert.deepEqual(updateRes.body.data.user.profile.preferredLanguages, ['JavaScript', 'Go']);

    const secondReg = await request(app).post('/api/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@scaffoldai.dev',
      password: 'Password123!',
    });
    secondUserToken = secondReg.body.data.token;
  });

  it('runs a full 2-question interview with follow-up and 5-parameter evaluation', async () => {
    const createRes = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        role: 'Backend Developer',
        experienceLevel: 'Intermediate',
        category: 'Technical',
        programmingLanguage: 'JavaScript',
        totalQuestions: 2,
        timePerQuestionSeconds: 180,
      });

    assert.equal(createRes.status, 201);
    const interview = createRes.body.data.interview;
    firstInterviewId = interview._id;
    assert.equal(interview.questions.length, 1);
    assert.equal(interview.status, 'in_progress');

    // Second user cannot access first user's interview
    const forbiddenCheck = await request(app)
      .get(`/api/interviews/${firstInterviewId}`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    assert.equal(forbiddenCheck.status, 404);

    // Submit Q1 with follow-up requested
    const ans1Res = await request(app)
      .post(`/api/interviews/${firstInterviewId}/answer`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        questionNumber: 1,
        answer:
          'First, I separate API controllers from service logic and database models so latency bottlenecks can be profiled independently. Next, I add Redis caching, database indexes, and circuit-breaker timeouts to keep P99 latency predictable under load.',
        timeSpentSeconds: 72,
        requestFollowUp: true,
      });

    assert.equal(ans1Res.status, 200);
    assert.equal(ans1Res.body.data.isCompleted, false);
    assert.ok(ans1Res.body.data.evaluatedQuestion.evaluation.overallScore > 0);
    assert.ok(ans1Res.body.data.evaluatedQuestion.evaluation.improvedSampleAnswer);
    assert.equal(ans1Res.body.data.nextQuestion.questionNumber, 2);
    assert.equal(ans1Res.body.data.nextQuestion.isFollowUp, true);

    // Submit Q2 (final)
    const ans2Res = await request(app)
      .post(`/api/interviews/${firstInterviewId}/answer`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        questionNumber: 2,
        answer:
          'Under high concurrency, I would add request rate limiting, idempotency keys, and read replicas while accepting eventual consistency on non-critical analytics views.',
        timeSpentSeconds: 58,
      });

    assert.equal(ans2Res.status, 200);
    assert.equal(ans2Res.body.data.isCompleted, true);
    assert.equal(ans2Res.body.data.interview.status, 'completed');
    assert.ok(ans2Res.body.data.interview.overallScore > 0);
    assert.ok(ans2Res.body.data.interview.evaluationSummary.parameterAverages.technicalAccuracy > 0);
  });

  it('supports dashboard analytics, interview history, and session comparison', async () => {
    const createSecond = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        role: 'Full Stack Developer',
        experienceLevel: 'Intermediate',
        category: 'Behavioural',
        programmingLanguage: 'TypeScript',
        totalQuestions: 1,
      });

    secondInterviewId = createSecond.body.data.interview._id;

    await request(app)
      .post(`/api/interviews/${secondInterviewId}/answer`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        questionNumber: 1,
        answer:
          'In a recent sprint, our team disagreed on migrating state management. I benchmarked both options on a sample route, shared latency metrics with the team, and we aligned on a phased rollout that cut bugs by 30%.',
        timeSpentSeconds: 64,
      });

    const dashRes = await request(app)
      .get('/api/interviews/dashboard')
      .set('Authorization', `Bearer ${authToken}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.data.totalCompleted, 2);
    assert.equal(dashRes.body.data.performanceTrend.length, 2);

    const histRes = await request(app)
      .get('/api/interviews/history?category=Technical')
      .set('Authorization', `Bearer ${authToken}`);
    assert.equal(histRes.status, 200);
    assert.equal(histRes.body.data.interviews.length, 1);

    const cmpRes = await request(app)
      .get(`/api/interviews/compare?ids=${firstInterviewId},${secondInterviewId}`)
      .set('Authorization', `Bearer ${authToken}`);
    assert.equal(cmpRes.status, 200);
    assert.equal(cmpRes.body.data.sessions.length, 2);
  });
});
