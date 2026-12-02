import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trash2,
  GitCompare,
  PlayCircle,
  ExternalLink,
  X,
  PlusCircle,
} from 'lucide-react';
import { interviewApi } from '../api/client.js';
import { PARAMETER_LABELS } from '../components/PerformanceCharts.jsx';

export function InterviewHistoryPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [selectedIds, setSelectedIds] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [comparing, setComparing] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await interviewApi.getHistory({
        status: statusFilter,
        category: categoryFilter,
      });
      setInterviews(res.data.interviews || []);
    } catch (err) {
      setError(err.message || 'Unable to fetch interview history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [statusFilter, categoryFilter]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) return;
    setComparing(true);
    setError('');
    try {
      const res = await interviewApi.compare(selectedIds);
      setComparisonData(res.data.sessions || []);
    } catch (err) {
      setError(err.message || 'Failed to compare sessions');
    } finally {
      setComparing(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await interviewApi.delete(id);
      setInterviews((prev) => prev.filter((item) => item._id !== id));
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    } catch (err) {
      setError(err.message || 'Unable to delete session');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Interview History & Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review past sessions or select 2–4 completed interviews to compare performance side by
            side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length >= 2 ? (
            <button
              type="button"
              onClick={handleCompare}
              disabled={comparing}
              className="saas-btn-primary"
            >
              <GitCompare className="h-4 w-4" />
              {comparing ? 'Comparing...' : `Compare Selected (${selectedIds.length})`}
            </button>
          ) : null}

          <Link to="/interview/setup" className="saas-btn-secondary">
            <PlusCircle className="h-4 w-4" />
            New Session
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="saas-card flex flex-wrap items-center gap-3 p-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="saas-input w-auto min-w-[160px]"
        >
          <option value="">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="in_progress">In Progress</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="saas-input w-auto min-w-[160px]"
        >
          <option value="">All Categories</option>
          <option value="Technical">Technical</option>
          <option value="HR">HR</option>
          <option value="Behavioural">Behavioural</option>
        </select>

        {selectedIds.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setSelectedIds([]);
              setComparisonData(null);
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
          >
            Clear selection ({selectedIds.length})
          </button>
        ) : (
          <span className="ml-auto text-xs text-slate-400">
            Tip: Check 2–4 completed sessions to compare dimensions
          </span>
        )}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      ) : null}

      {/* Comparison Matrix */}
      {comparisonData && comparisonData.length >= 2 ? (
        <div className="saas-card overflow-hidden p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Multi-Session Comparison
            </h2>
            <button
              type="button"
              onClick={() => setComparisonData(null)}
              className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-3 pr-4">Dimension</th>
                  {comparisonData.map((s) => (
                    <th key={s.id} className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{s.role}</div>
                      <div className="text-[11px] font-normal text-slate-500">
                        {s.category} • {new Date(s.createdAt).toLocaleDateString()}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr className="bg-brand-50/40 font-semibold dark:bg-brand-950/20">
                  <td className="py-3 pr-4 text-slate-900 dark:text-white">Overall Score</td>
                  {comparisonData.map((s) => (
                    <td key={s.id} className="px-4 py-3 font-mono text-brand-700 dark:text-brand-300">
                      {s.overallScore}/100
                    </td>
                  ))}
                </tr>
                {PARAMETER_LABELS.map(({ key, label }) => (
                  <tr key={key}>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">{label}</td>
                    {comparisonData.map((s) => (
                      <td key={s.id} className="px-4 py-3 font-mono text-slate-900 dark:text-white">
                        {s.parameterAverages?.[key] ?? 0}/100
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* History List */}
      <div className="saas-card overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
            ))}
          </div>
        ) : interviews.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No interview sessions match your current filters.
            </p>
            <Link to="/interview/setup" className="saas-btn-primary mt-4 inline-flex">
              Start an Interview
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {interviews.map((session) => {
              const isCompleted = session.status === 'completed';
              const isChecked = selectedIds.includes(session._id);

              return (
                <div
                  key={session._id}
                  className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50/70 dark:hover:bg-slate-900/60 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <input
                      type="checkbox"
                      disabled={!isCompleted || (!isChecked && selectedIds.length >= 4)}
                      checked={isChecked}
                      onChange={() => toggleSelect(session._id)}
                      title={
                        isCompleted
                          ? 'Select to compare'
                          : 'Complete this session before comparing'
                      }
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 disabled:opacity-40"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-slate-900 dark:text-white">
                          {session.title}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {isCompleted ? 'Completed' : 'In Progress'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Stack: {session.programmingLanguage} • {session.questions?.length || 0}/
                        {session.totalQuestions} questions •{' '}
                        {new Date(session.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    {isCompleted ? (
                      <>
                        <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-sm font-bold text-slate-900 dark:bg-slate-800 dark:text-white">
                          {session.overallScore}/100
                        </span>
                        <Link
                          to={`/interview/${session._id}/results`}
                          className="saas-btn-secondary py-1.5 text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Results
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

                    <button
                      type="button"
                      onClick={() => handleDelete(session._id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      aria-label="Delete session"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
