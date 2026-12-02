import { Link } from 'react-router-dom';
import {
  BrainCircuit,
  Sparkles,
  Timer,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const features = [
  {
    icon: Sparkles,
    title: 'Dual-LLM Adaptive Questioning',
    description:
      'Powered by OpenAI GPT and Mistral AI to craft role-specific questions and intelligent follow-ups without repetition.',
  },
  {
    icon: BarChart3,
    title: '5-Dimension AI Evaluation',
    description:
      'Scored across Technical Accuracy, Communication, Problem-Solving, Relevance, and Clarity with improved sample answers.',
  },
  {
    icon: Timer,
    title: 'Realistic Timed Sessions',
    description:
      'One question at a time with per-question countdown timers, hints, code-friendly editor, and persistent session progress.',
  },
  {
    icon: Layers,
    title: 'History & Session Comparison',
    description:
      'Track score trajectories over time, inspect past transcripts, and compare up to four completed sessions side by side.',
  },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight">ScaffoldAI</span>
              <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                Interview-IQ
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard" className="saas-btn-primary">
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="saas-btn-secondary hidden sm:inline-flex">
                  Log in
                </Link>
                <Link to="/signup" className="saas-btn-primary">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800/60 dark:bg-brand-950/50 dark:text-brand-300">
              <Sparkles className="h-3.5 w-3.5" />
              GPT & Mistral Powered Mock Interview Studio
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
              Master technical & HR interviews with{' '}
              <span className="text-brand-600 dark:text-brand-400">structured AI feedback.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              ScaffoldAI (Interview-IQ) simulates realistic technical, HR, and behavioural interviews
              tailored to your target role and stack—then evaluates every response across five core
              hiring dimensions.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={user ? '/interview/setup' : '/signup'} className="saas-btn-primary px-6 py-3 text-base">
                Start Free Mock Interview
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to={user ? '/dashboard' : '/login'} className="saas-btn-secondary px-6 py-3 text-base">
                {user ? 'Open Performance Dashboard' : 'Sign In to Account'}
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Dynamic Follow-up Questions
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Improved Sample Answers
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Secure Session History
              </span>
            </div>
          </div>

          {/* Preview Card */}
          <div className="lg:col-span-5">
            <div className="saas-card overflow-hidden p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                    Sample Evaluation Report
                  </span>
                  <h3 className="mt-0.5 font-display text-lg font-bold">
                    Full Stack Developer • Intermediate
                  </h3>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 font-display text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  86
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  { label: 'Technical Accuracy', score: 88 },
                  { label: 'Communication Skills', score: 84 },
                  { label: 'Problem-Solving Ability', score: 87 },
                  { label: 'Relevance of Answer', score: 90 },
                  { label: 'Clarity & Structure', score: 81 },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div className="mb-1 flex justify-between font-medium text-slate-700 dark:text-slate-300">
                      <span>{metric.label}</span>
                      <span className="font-mono font-semibold">{metric.score}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-brand-600 dark:bg-brand-500"
                        style={{ width: `${metric.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">
                  AI Coach Insight:{' '}
                </span>
                Strong explanation of JWT stateless verification and database indexing. Adding
                concrete latency benchmarks will elevate senior-level readiness.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Built for deliberate, measurable interview preparation
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Every session adapts to your experience level and saves structured feedback so you can
              spot blind spots fast.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <div key={title} className="saas-card p-6">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/70 dark:text-brand-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
