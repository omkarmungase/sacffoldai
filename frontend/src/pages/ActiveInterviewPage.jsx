import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  Lightbulb,
  Send,
  Sparkles,
  CheckCircle2,
  Flag,
  GitBranch,
  AlertCircle,
} from 'lucide-react';
import { interviewApi } from '../api/client.js';

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ActiveInterviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [answer, setAnswer] = useState('');
  const [requestFollowUp, setRequestFollowUp] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState('');
  const [lastFeedback, setLastFeedback] = useState(null);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await interviewApi.getById(id);
        const session = res.data.interview;
        if (!active) return;

        if (session.status === 'completed') {
          navigate(`/interview/${id}/results`, { replace: true });
          return;
        }
        setInterview(session);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load interview session');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const currentQuestion = interview?.questions?.[interview.questions.length - 1] || null;

  useEffect(() => {
    if (!currentQuestion || interview?.status === 'completed') return undefined;

    setElapsedSeconds(0);
    setShowHints(false);

    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentQuestion?.questionNumber, interview?.status]);

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const updated = `${answer.slice(0, start)}  ${answer.slice(end)}`;
      setAnswer(updated);
      requestAnimationFrame(() => {
        e.target.selectionStart = start + 2;
        e.target.selectionEnd = start + 2;
      });
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!currentQuestion || submitting) return;

    setError('');
    setSubmitting(true);
    try {
      const res = await interviewApi.submitAnswer(id, {
        questionNumber: currentQuestion.questionNumber,
        answer,
        timeSpentSeconds: elapsedSeconds,
        requestFollowUp,
      });

      const updatedInterview = res.data.interview;
      setLastFeedback(res.data.evaluatedQuestion?.evaluation || null);

      if (res.data.isCompleted) {
        navigate(`/interview/${id}/results`, { replace: true });
        return;
      }

      setInterview(updatedInterview);
      setAnswer('');
      setRequestFollowUp(false);
    } catch (err) {
      setError(err.message || 'Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishEarly = async () => {
    if (finishing) return;
    setFinishing(true);
    try {
      await interviewApi.complete(id);
      navigate(`/interview/${id}/results`, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to complete session');
      setFinishing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-16 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    );
  }

  if (!interview || !currentQuestion) {
    return (
      <div className="saas-card mx-auto max-w-2xl p-6 text-sm text-rose-600 dark:text-rose-400">
        {error || 'Interview session could not be loaded.'}
      </div>
    );
  }

  const timeLimit = interview.timePerQuestionSeconds || 0;
  const remaining = timeLimit > 0 ? timeLimit - elapsedSeconds : null;
  const isLowTime = remaining !== null && remaining <= 30 && remaining > 0;
  const isOverTime = remaining !== null && remaining <= 0;
  const progressPct = Math.round((currentQuestion.questionNumber / interview.totalQuestions) * 100);
  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const isLastQuestion = currentQuestion.questionNumber >= interview.totalQuestions;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Top Progress & Timer Bar */}
      <div className="saas-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                {interview.role}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {interview.experienceLevel}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {interview.category} • {interview.programmingLanguage}
              </span>
            </div>
            <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              Question {currentQuestion.questionNumber} of {interview.totalQuestions}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold ${
                isOverTime
                  ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  : isLowTime
                  ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
              }`}
            >
              <Clock className="h-4 w-4" />
              {timeLimit > 0
                ? isOverTime
                  ? `Overtime +${formatClock(Math.abs(remaining))}`
                  : formatClock(remaining)
                : `Elapsed ${formatClock(elapsedSeconds)}`}
            </div>

            <button
              type="button"
              onClick={handleFinishEarly}
              disabled={finishing || submitting}
              className="saas-btn-secondary py-2 text-xs"
            >
              <Flag className="h-3.5 w-3.5" />
              {finishing ? 'Finalizing...' : 'End Session'}
            </button>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Previous Question Quick Score Toast */}
      {lastFeedback ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2 font-medium text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Previous answer evaluated — Score: {lastFeedback.overallScore}/100
          </div>
          <span className="text-xs text-emerald-700 dark:text-emerald-400">
            {lastFeedback.strengths?.[0] || 'Saved to your session transcript'}
          </span>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {/* Question Card */}
      <div className="saas-card p-6 sm:p-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              {currentQuestion.topic}
            </span>
            {currentQuestion.isFollowUp ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                <GitBranch className="h-3 w-3" />
                Follow-up Question
              </span>
            ) : null}
          </div>

          <span className="font-mono text-[11px] text-slate-400">
            AI Engine: {currentQuestion.aiProvider}
          </span>
        </div>

        <h2 className="font-display text-xl font-bold leading-snug text-slate-900 dark:text-white sm:text-2xl">
          {currentQuestion.prompt}
        </h2>

        {currentQuestion.hints?.length ? (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowHints((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 dark:text-amber-400"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {showHints ? 'Hide interviewer hints' : 'Need a hint?'}
            </button>
            {showHints ? (
              <ul className="mt-2 space-y-1.5 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                {currentQuestion.hints.map((hint, idx) => (
                  <li key={idx}>• {hint}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {/* Answer Editor */}
        <form onSubmit={handleSubmitAnswer} className="mt-6 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Your Response (Tab inserts indentation for code snippets)
              </label>
              <span className="font-mono text-xs text-slate-400">
                {wordCount} words • {answer.length} chars
              </span>
            </div>
            <textarea
              rows={9}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Structure your answer clearly: state your core approach, explain trade-offs or edge cases, and share a concrete example..."
              className="saas-input font-sans leading-relaxed"
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            {!isLastQuestion ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={requestFollowUp}
                  onChange={(e) => setRequestFollowUp(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                Ask a contextual follow-up question based on this answer
              </label>
            ) : (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                This is the final question. Submitting will generate your full evaluation report.
              </span>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="saas-btn-primary px-6 py-2.5"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? 'Evaluating with AI...'
                : isLastQuestion
                ? 'Submit & View Final Report'
                : 'Submit & Next Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
