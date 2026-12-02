import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  TrendingUp,
  MessageSquareText,
  PlusCircle,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  PlayCircle,
} from 'lucide-react';
import { interviewApi } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ParameterScoreBars, PerformanceTrendChart } from '../components/PerformanceCharts.jsx';

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const res = await interviewApi.getDashboard();
        if (active) setStats(res.data);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard metrics');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="saas-card p-6 text-sm text-rose-600 dark:text-rose-400">
        {error}
      </div>
    );
  }

  const statCards = [
    {
      label: 'Interviews Completed',
      value: stats?.totalCompleted ?? 0,
      sub: `${stats?.inProgressCount ?? 0} in progress`,
      icon: CheckCircle2,
      accent: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-400',
    },
    {
      label: 'Average Score',
      value: `${stats?.averageScore ?? 0}/100`,
      sub: 'Across completed sessions',
      icon: TrendingUp,
      accent: 'text-brand-600 bg-brand-500/10 dark:text-brand-400',
    },
    {
      label: 'Best Session Score',
      value: `${stats?.bestScore ?? 0}/100`,
      sub: 'Personal benchmark',
      icon: Award,
      accent: 'text-amber-600 bg-amber-500/10 dark:text-amber-400',
    },
    {
      label: 'Questions Answered',
      value: stats?.totalQuestionsAnswered ?? 0,
      sub: 'Evaluated by AI',
      icon: MessageSquareText,
      accent: 'text-sky-600 bg-sky-500/10 dark:text-sky-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="saas-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track your readiness for{' '}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {user?.profile?.targetRole || 'Software Engineering'}
            </span>{' '}
            ({user?.profile?.experienceLevel || 'Intermediate'}).
          </p>
        </div>

        <Link to="/interview/setup" className="saas-btn-primary shrink-0">
          <PlusCircle className="h-4 w-4" />
          Configure New Interview
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ label, value, sub, icon: Icon, accent }) => (
          <div key={label} className="saas-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label}
              </span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {value}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="saas-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Performance Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Overall score progression across your recent completed interviews
              </p>
            </div>
          </div>
          <PerformanceTrendChart data={stats?.performanceTrend || []} />
        </div>

        <div className="saas-card p-6 lg:col-span-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              5-Dimension Competency Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Average scores across all evaluated interview answers
            </p>
          </div>
          <ParameterScoreBars scores={stats?.parameterAverages || {}} />
        </div>
      </div>

      {/* Insights & Category Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="saas-card p-6 lg:col-span-4">
          <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-emerald-500" />
            Top Strengths
          </h2>
          {stats?.topStrengths?.length ? (
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {stats.topStrengths.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-2.5 dark:border-emerald-900/40 dark:bg-emerald-950/20"
                >
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Complete an interview to surface recurring strengths.
            </p>
          )}
        </div>

        <div className="saas-card p-6 lg:col-span-4">
          <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Areas Requiring Improvement
          </h2>
          {stats?.areasToImprove?.length ? (
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {stats.areasToImprove.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-amber-200/70 bg-amber-50/50 px-3.5 py-2.5 dark:border-amber-900/40 dark:bg-amber-950/20"
                >
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No improvement areas logged yet—start a practice session!
            </p>
          )}
        </div>

        <div className="saas-card p-6 lg:col-span-4">
          <h2 className="mb-4 font-display text-base font-bold text-slate-900 dark:text-white">
            Category Readiness
          </h2>
          <div className="space-y-3">
            {(stats?.categoryBreakdown || []).map((cat) => (
              <div
                key={cat.category}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 px-4 py-3 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {cat.category}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {cat.count} completed session{cat.count === 1 ? '' : 's'}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-brand-600 dark:text-brand-400">
                  {cat.averageScore}/100
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Interviews */}
      <div className="saas-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Recent Interview History
          </h2>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {stats?.recentInterviews?.length ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {stats.recentInterviews.map((session) => (
              <div
                key={session._id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {session.title}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        session.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {session.status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {session.programmingLanguage} • {session.questions?.length || 0}/
                    {session.totalQuestions} questions •{' '}
                    {new Date(session.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  {session.status === 'completed' ? (
                    <>
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {session.overallScore}/100
                      </span>
                      <Link
                        to={`/interview/${session._id}/results`}
                        className="saas-btn-secondary py-1.5 text-xs"
                      >
                        View Results
                      </Link>
                    </>
                  ) : (
                    <Link
                      to={`/interview/${session._id}`}
                      className="saas-btn-primary py-1.5 text-xs"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Resume
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You have not started any mock interviews yet.
            </p>
            <Link to="/interview/setup" className="saas-btn-primary mt-4 inline-flex">
              Launch Your First Interview
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
