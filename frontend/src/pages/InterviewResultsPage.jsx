import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Sparkles,
  Clock,
  PlusCircle,
} from 'lucide-react';
import { interviewApi } from '../api/client.js';
import { ScoreRing } from '../components/ScoreRing.jsx';
import { ParameterScoreBars } from '../components/PerformanceCharts.jsx';

export function InterviewResultsPage() {
  const { id } = useParams();
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadResults() {
      try {
        const res = await interviewApi.getById(id);
        if (active) setInterview(res.data.interview);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load interview results');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResults();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    );
  }

  if (error || !interview) {
    return (
      <div className="saas-card mx-auto max-w-3xl p-6 text-sm text-rose-600 dark:text-rose-400">
        {error || 'Results not found.'}
      </div>
    );
  }

  const summary = interview.evaluationSummary || {};

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Interview History
        </Link>

        <Link to="/interview/setup" className="saas-btn-primary">
          <PlusCircle className="h-4 w-4" />
          Practice Again
        </Link>
      </div>

      {/* Overview Header Card */}
      <div className="saas-card grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
        <div className="flex flex-col items-center gap-5 sm:flex-row lg:col-span-7">
          <ScoreRing score={interview.overallScore || summary.overallScore || 0} size={116} label="Overall" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                {interview.role}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {interview.experienceLevel} • {interview.category}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Interview Performance Report
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {summary.executiveSummary || 'Detailed AI evaluation across all answered questions.'}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 dark:border-slate-800 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            5-Parameter Averages
          </h3>
          <ParameterScoreBars scores={summary.parameterAverages || {}} />
        </div>
      </div>

      {/* Aggregate Strengths / Weaknesses / Suggestions */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="saas-card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Key Strengths
          </h2>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {(summary.strengths || []).map((item, idx) => (
              <li key={idx} className="rounded-lg bg-emerald-50/60 p-2.5 dark:bg-emerald-950/20">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="saas-card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4" />
            Areas to Strengthen
          </h2>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {(summary.weaknesses || []).map((item, idx) => (
              <li key={idx} className="rounded-lg bg-amber-50/60 p-2.5 dark:bg-amber-950/20">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="saas-card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-brand-700 dark:text-brand-400">
            <Lightbulb className="h-4 w-4" />
            Actionable Suggestions
          </h2>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {(summary.suggestions || []).map((item, idx) => (
              <li key={idx} className="rounded-lg bg-brand-50/60 p-2.5 dark:bg-brand-950/20">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Question-by-Question Breakdown */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Question-by-Question Evaluation
        </h2>

        {interview.questions.map((q) => (
          <div key={q.questionNumber} className="saas-card space-y-5 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                    Q{q.questionNumber}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {q.topic}
                  </span>
                  {q.isFollowUp ? (
                    <span className="rounded-md bg-violet-100 px-2 py-0.5 font-medium text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                      Follow-Up
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Clock className="h-3 w-3" />
                    {q.timeSpentSeconds || 0}s
                  </span>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                  {q.prompt}
                </h3>
              </div>

              {q.evaluation ? (
                <div className="shrink-0 rounded-xl bg-slate-100 px-3.5 py-2 text-center dark:bg-slate-800">
                  <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                    {q.evaluation.overallScore}
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Score
                  </div>
                </div>
              ) : null}
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Your Answer
                  </h4>
                  <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    {q.answer?.trim() ? q.answer : 'No response submitted for this question.'}
                  </div>
                </div>

                {q.evaluation?.improvedSampleAnswer ? (
                  <div>
                    <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      Improved Sample Answer
                    </h4>
                    <div className="rounded-xl border border-brand-200/70 bg-brand-50/40 p-4 text-sm leading-relaxed text-slate-700 dark:border-brand-900/50 dark:bg-brand-950/20 dark:text-slate-200">
                      {q.evaluation.improvedSampleAnswer}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="space-y-4 lg:col-span-5">
                {q.evaluation ? (
                  <>
                    <ParameterScoreBars scores={q.evaluation.scores} />
                    {q.evaluation.suggestions?.length ? (
                      <div className="rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-950">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          Coach Feedback:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {q.evaluation.suggestions.join(' ')}
                        </span>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">This question was not evaluated.</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
