import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Play, Clock, Cpu, Code2, Briefcase } from 'lucide-react';
import { interviewApi } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_PRESETS = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'DevOps Engineer',
  'Mobile Developer',
  'System Architect',
];

const LANGUAGES = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'Go',
  'SQL',
  'General',
];

export function InterviewSetupPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(user?.profile?.targetRole || 'Full Stack Developer');
  const [customRole, setCustomRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState(
    user?.profile?.experienceLevel || 'Intermediate'
  );
  const [category, setCategory] = useState('Technical');
  const [programmingLanguage, setProgrammingLanguage] = useState(
    user?.profile?.preferredLanguages?.[0] || 'JavaScript'
  );
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [timePerQuestionSeconds, setTimePerQuestionSeconds] = useState(180);
  const [aiProviderPreference, setAiProviderPreference] = useState('auto');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const effectiveRole = role === '__custom__' ? customRole.trim() : role;

  const handleStart = async (e) => {
    e.preventDefault();
    if (!effectiveRole) {
      setError('Please enter a job role.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await interviewApi.create({
        role: effectiveRole,
        experienceLevel,
        category,
        programmingLanguage,
        totalQuestions: Number(totalQuestions),
        timePerQuestionSeconds: Number(timePerQuestionSeconds),
        aiProviderPreference,
      });
      navigate(`/interview/${res.data.interview._id}`);
    } catch (err) {
      setError(err.message || 'Unable to start interview session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Configure Mock Interview
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize your session parameters. ScaffoldAI generates unique questions tailored to your
          selections.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleStart} className="saas-card space-y-6 p-6 sm:p-8">
        {/* Role */}
        <div>
          <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <Briefcase className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            Target Job Role
          </label>
          <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {ROLE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRole(preset)}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  role === preset
                    ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/60 dark:text-brand-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                {preset}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setRole('__custom__')}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                role === '__custom__'
                  ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/60 dark:text-brand-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60'
              }`}
            >
              + Custom Role
            </button>
          </div>
          {role === '__custom__' ? (
            <input
              type="text"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              placeholder="e.g., Cloud Security Engineer"
              className="saas-input mt-3"
              required
            />
          ) : null}
        </div>

        {/* Experience Level & Category */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Experience Level
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setExperienceLevel(lvl)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    experienceLevel === lvl
                      ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/60 dark:text-brand-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Interview Category
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['Technical', 'HR', 'Behavioural'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    category === cat
                      ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/60 dark:text-brand-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Programming Language, Question Count, Timer */}
        <div className="grid gap-6 sm:grid-cols-3">
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <Code2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              Programming Language
            </label>
            <select
              value={programmingLanguage}
              onChange={(e) => setProgrammingLanguage(e.target.value)}
              className="saas-input"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Number of Questions
            </label>
            <select
              value={totalQuestions}
              onChange={(e) => setTotalQuestions(Number(e.target.value))}
              className="saas-input"
            >
              {[3, 5, 7, 10].map((count) => (
                <option key={count} value={count}>
                  {count} Questions
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <Clock className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              Timer per Question
            </label>
            <select
              value={timePerQuestionSeconds}
              onChange={(e) => setTimePerQuestionSeconds(Number(e.target.value))}
              className="saas-input"
            >
              <option value={120}>2 Minutes</option>
              <option value={180}>3 Minutes (Recommended)</option>
              <option value={300}>5 Minutes</option>
              <option value={0}>Untimed Practice</option>
            </select>
          </div>
        </div>

        {/* AI Engine Selector */}
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <Cpu className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            AI Interviewer Engine
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                id: 'auto',
                name: 'Auto (GPT / Mistral)',
                desc: 'Automatically selects available LLM with failover',
              },
              {
                id: 'openai',
                name: 'OpenAI GPT',
                desc: 'Prioritize OpenAI GPT for questions & scoring',
              },
              {
                id: 'mistral',
                name: 'Mistral AI',
                desc: 'Prioritize Mistral AI for questions & scoring',
              },
            ].map((engine) => (
              <button
                key={engine.id}
                type="button"
                onClick={() => setAiProviderPreference(engine.id)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  aiProviderPreference === engine.id
                    ? 'border-brand-600 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-950/50'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">{engine.name}</div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {engine.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col-reverse items-center justify-between gap-4 border-t border-slate-100 pt-6 dark:border-slate-800 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Sparkles className="h-4 w-4 text-brand-500" />
            Questions are saved automatically as you progress.
          </div>

          <button type="submit" disabled={submitting} className="saas-btn-primary w-full px-6 py-3 sm:w-auto">
            <Play className="h-4 w-4" />
            {submitting ? 'Generating First Question...' : 'Launch Interview Session'}
          </button>
        </div>
      </form>
    </div>
  );
}
