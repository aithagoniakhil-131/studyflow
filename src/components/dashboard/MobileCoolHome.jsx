import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePomodoro } from '../../context/PomodoroContext';
import { getRankFromLevel } from '../../services/gamificationEngine';
import { sfx } from '../../services/sfxEngine';
import {
  Timer, CheckSquare, Target, StickyNote, Radar, Bot,
  Flame, Zap, Play, ArrowRight, Calendar, Sparkles
} from 'lucide-react';

export default function MobileCoolHome({
  userName = 'Student',
  studyTimeStr = '0m',
  progressPct = 0,
  tasksCount = '0/0',
  pendingCount = 0,
  streak = 0,
  disciplineScore = 0,
  levelInfo = { currentLevel: 1, currentXP: 0, xpToNextLevel: 100, progressPercentage: 0 },
  upcomingExams = []
}) {
  const navigate = useNavigate();
  const { isActive, isPaused, remainingSeconds } = usePomodoro();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hours = now.getHours();
  let greeting = 'Good morning';
  if (hours >= 12 && hours < 17) greeting = 'Good afternoon';
  else if (hours >= 17) greeting = 'Good evening';

  const firstName = (userName || 'Student').split(' ')[0];
  const rank = getRankFromLevel(levelInfo.currentLevel);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const quickTiles = [
    {
      label: 'Focus Timer',
      sub: isActive ? formatTimer(remainingSeconds) : 'Deep Work',
      path: '/focus',
      icon: Timer,
      gradient: 'from-sky-500/20 to-indigo-500/10 border-sky-400/30',
      iconBg: 'bg-sky-400/20 text-sky-300 border-sky-400/30'
    },
    {
      label: 'My Tasks',
      sub: `${pendingCount} pending`,
      path: '/tasks',
      icon: CheckSquare,
      gradient: 'from-purple-500/20 to-indigo-500/10 border-purple-400/30',
      iconBg: 'bg-purple-400/20 text-purple-300 border-purple-400/30'
    },
    {
      label: 'Routine',
      sub: `${streak}d streak`,
      path: '/habits',
      icon: Target,
      gradient: 'from-amber-500/20 to-orange-500/10 border-amber-400/30',
      iconBg: 'bg-amber-400/20 text-amber-300 border-amber-400/30'
    },
    {
      label: 'Notes & Sticky',
      sub: 'Quick pins',
      path: '/notes',
      icon: StickyNote,
      gradient: 'from-emerald-500/20 to-teal-500/10 border-emerald-400/30',
      iconBg: 'bg-emerald-400/20 text-emerald-300 border-emerald-400/30'
    },
    {
      label: 'AI Updates',
      sub: 'Live radar',
      path: '/ai-updates',
      icon: Radar,
      gradient: 'from-cyan-500/20 to-blue-500/10 border-cyan-400/30',
      iconBg: 'bg-cyan-400/20 text-cyan-300 border-cyan-400/30'
    },
    {
      label: 'AI Tutor',
      sub: 'Ask anything',
      path: '/ai-assistant',
      icon: Bot,
      gradient: 'from-rose-500/20 to-purple-500/10 border-rose-400/30',
      iconBg: 'bg-rose-400/20 text-rose-300 border-rose-400/30'
    }
  ];

  const topExam = upcomingExams[0] || null;

  return (
    <div className="space-y-4 text-left">
      {/* 1. Super Cool Mobile Hero Greeting Card */}
      <div className="relative rounded-3xl overflow-hidden border border-white/[0.12] shadow-2xl">
        <img
          src="/assets/motivation/dashboard-motivation.png"
          alt="StudyFlow Companion"
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/80 to-[#090A0F]/55" />

        <div className="relative z-10 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/20 bg-zinc-900 flex-shrink-0 shadow-lg">
                <img
                  src={rank.art}
                  alt={rank.title}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-zinc-300 block">
                  {greeting} 👋
                </span>
                <h1 className="text-2xl font-extrabold font-display text-white tracking-tight truncate">
                  {firstName}
                </h1>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-xs font-bold text-amber-300">
                <Flame className="w-3.5 h-3.5 fill-amber-400/30" />
                {streak}d
              </span>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${rank.badgeCls}`}>
                {rank.title} Lv.{levelInfo.currentLevel}
              </span>
            </div>
          </div>

          {/* XP Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-300 font-semibold flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                {levelInfo.currentXP} XP
              </span>
              <span className="text-zinc-400 tabular-nums">
                {levelInfo.progressPercentage}% to Lv {levelInfo.currentLevel + 1}
              </span>
            </div>
            <div className="w-full h-2 bg-white/[0.1] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-indigo-400 to-white rounded-full transition-all duration-500"
                style={{ width: `${Math.max(5, levelInfo.progressPercentage)}%` }}
              />
            </div>
          </div>

          {/* Primary Focus Launch Button */}
          <button
            onClick={() => {
              sfx.click();
              navigate('/focus');
            }}
            className="w-full py-3 px-4 rounded-2xl bg-white text-zinc-950 font-extrabold text-sm flex items-center justify-between shadow-[0_6px_25px_rgba(255,255,255,0.18)] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" />
              {isActive
                ? (isPaused ? `Resume Focus (${formatTimer(remainingSeconds)})` : `Focus Running • ${formatTimer(remainingSeconds)}`)
                : `Start Deep Focus • ${studyTimeStr} today`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Big, Clear, Noticeable Mobile App Control Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-300" /> Quick Controls
          </span>
          <span className="text-xs text-zinc-500">Tap to open</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {quickTiles.map(tile => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                onClick={() => {
                  sfx.click();
                  navigate(tile.path);
                }}
                className={`rounded-2xl border bg-gradient-to-br ${tile.gradient} p-4 flex items-center gap-3.5 text-left active:scale-95 transition-all min-h-[76px] cursor-pointer shadow-lg`}
              >
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${tile.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white leading-tight truncate">{tile.label}</div>
                  <div className="text-xs text-zinc-300/80 mt-0.5 truncate">{tile.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Mobile Key Metrics Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rayse-surface rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Tasks</div>
          <div className="text-lg font-extrabold font-display text-white mt-0.5 tabular-nums">{tasksCount}</div>
          <div className="text-[11px] text-sky-300 font-semibold">{progressPct}%</div>
        </div>
        <div className="rayse-surface rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Focus</div>
          <div className="text-lg font-extrabold font-display text-emerald-300 mt-0.5 tabular-nums">{studyTimeStr}</div>
          <div className="text-[11px] text-zinc-400">Today</div>
        </div>
        <div className="rayse-surface rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Score</div>
          <div className="text-lg font-extrabold font-display text-amber-300 mt-0.5 tabular-nums">{disciplineScore}</div>
          <div className="text-[11px] text-zinc-400">/100</div>
        </div>
      </div>

      {/* 4. Next Exam Alert Strip (if any) */}
      {topExam && (
        <button
          onClick={() => navigate('/exams')}
          className="w-full rayse-surface rounded-2xl p-4 flex items-center justify-between gap-3 text-left active:scale-[0.98] transition-all cursor-pointer border-l-4 border-l-amber-400"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Calendar className="w-5 h-5 text-amber-300 flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">{topExam.title}</div>
              <div className="text-xs text-zinc-400 truncate">{topExam.subject} • {topExam.date}</div>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 flex-shrink-0">
            {topExam.countdown}
          </span>
        </button>
      )}
    </div>
  );
}
