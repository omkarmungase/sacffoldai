export function ScoreRing({ score = 0, size = 96, strokeWidth = 8, label = 'Score' }) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;

  const colorClass =
    safeScore >= 80
      ? 'text-emerald-500'
      : safeScore >= 60
      ? 'text-brand-500'
      : safeScore >= 40
      ? 'text-amber-500'
      : 'text-rose-500';

  return (
    <div className="relative inline-flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${colorClass} transition-all duration-700`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold text-slate-900 dark:text-white">{safeScore}</span>
        {label ? <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</span> : null}
      </div>
    </div>
  );
}
