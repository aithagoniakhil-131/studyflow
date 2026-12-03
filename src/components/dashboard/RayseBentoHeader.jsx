import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePomodoro } from '../../context/PomodoroContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Play, Pause, Timer, ArrowRight, Calendar, CheckCircle2, Sparkles, Zap } from 'lucide-react';

export default function RayseBentoHeader({
  studyTimeStr = '0m',
  streak = 0,
  levelInfo = { currentLevel: 1, currentXP: 0, xpToNextLevel: 100, progressPercentage: 0 },
  upcomingExams = [],
  semesterGoals = [],
  tasks = []
}) {
  const navigate = useNavigate();
  const { isActive, isPaused, remainingSeconds, subject } = usePomodoro();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hours24 = now.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const dayDateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });

  const formatTimer = (totalSecs) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Pick spotlight card target: nearest exam, else top semester goal
  const topExam = upcomingExams[0] || null;
  const topGoal = semesterGoals[0] || null;

  const examSyllabusTotal = topExam?.syllabus?.length || 0;
  const examSyllabusDone = topExam?.syllabus_completed?.length || 0;
  const examPct = examSyllabusTotal > 0 ? Math.round((examSyllabusDone / examSyllabusTotal) * 100) : 0;

  const todayStr = now.toISOString().split('T')[0];
  const todayPending = tasks.filter(t => t.due_date === todayStr && t.status !== 'completed' && t.status !== 'cancelled').slice(0, 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Hero: Rayse Segmented Digital Clock & Focus Hub */}
      <Card className="lg:col-span-7 relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between min-h-[228px]">
        {/* Subtle ambient corner glow */}
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-12 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isActive && !isPaused ? 'bg-emerald-400 animate-pulse' : 'bg-white/60'}`} />
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">
              {isActive ? `Focus Active • ${subject || 'General'}` : dayDateLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.08] text-zinc-300 flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-amber-300" />
              Lvl {levelInfo.currentLevel} • {levelInfo.currentXP} XP
            </span>
          </div>
        </div>

        {/* Center Hero Clock */}
        <div className="relative z-10 my-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-5xl sm:text-6xl md:text-[68px] font-bold font-mono tracking-tight text-white leading-none tabular-nums">
                {isActive ? formatTimer(remainingSeconds) : `${String(hours12).padStart(2, '0')}:${minutes}`}
              </span>
              {!isActive && (
                <span className="text-sm font-semibold uppercase tracking-widest text-zinc-400">
                  {ampm}
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-400 mt-2">
              {isActive
                ? (isPaused ? 'Pomodoro paused — resume whenever you are ready.' : 'Deep work session running. Stay locked in.')
                : `Focused ${studyTimeStr} today • ${streak} day consistency streak`}
            </p>
          </div>

          <Button
            variant="rayse"
            onClick={() => navigate('/focus')}
            className="rounded-xl px-4 py-2.5 text-sm flex-shrink-0"
          >
            {isActive ? (
              <>
                {isPaused ? <Pause className="w-3.5 h-3.5" /> : <Timer className="w-3.5 h-3.5" />}
                <span>Open Focus Timer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Focus Session</span>
              </>
            )}
          </Button>
        </div>

        {/* Bottom XP Progress Strip */}
        <div className="relative z-10 pt-3 border-t border-white/[0.06] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Level {levelInfo.currentLevel} Progress</span>
            <span className="tabular-nums text-zinc-300">{levelInfo.progressPercentage}% ({levelInfo.xpToNextLevel} XP to Lvl {levelInfo.currentLevel + 1})</span>
          </div>
          <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-400 via-indigo-400 to-white rounded-full transition-all duration-500"
              style={{ width: `${levelInfo.progressPercentage}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Right Hero: Spotlight Milestone / Exam Card (matching 'Travel to Japan' card) */}
      <Card className="lg:col-span-5 relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between min-h-[228px]">
        {/* Atmospheric background artwork / gradient */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none scale-105"
          style={{ backgroundImage: `url('/assets/motivation/focus-pomodoro.png')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0F] via-[#0A0B0F]/85 to-[#0A0B0F]/55 pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-300" />
            {topExam ? 'Next Exam Target' : topGoal ? 'Semester Goal' : 'Daily Focus Queue'}
          </span>

          {topExam ? (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/25">
              {topExam.countdown}
            </span>
          ) : (
            <button
              onClick={() => navigate('/exams')}
              className="text-[11px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Manage →
            </button>
          )}
        </div>

        <div className="relative z-10 my-3">
          {topExam ? (
            <>
              <h3 className="text-2xl font-bold font-display text-white tracking-tight truncate">
                {topExam.title}
              </h3>
              <p className="text-sm text-zinc-400 mt-0.5">
                {topExam.subject} • {topExam.date} {topExam.location ? `• ${topExam.location}` : ''}
              </p>

              {/* Syllabus Progress */}
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Syllabus Readiness</span>
                  <span className="text-white font-semibold tabular-nums">
                    {examSyllabusDone}/{examSyllabusTotal || 0} topics ({examPct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${examPct}%` }}
                  />
                </div>
              </div>
            </>
          ) : topGoal ? (
            <>
              <h3 className="text-xl font-bold font-display text-white tracking-tight truncate">
                {topGoal.title}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {topGoal.category} • Target {topGoal.target}
              </p>
              <div className="mt-4 text-xs text-zinc-300">
                Current progress: <span className="font-bold text-white">{topGoal.current_progress}</span>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <h3 className="text-lg font-bold font-display text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" /> Ready for Today
              </h3>
              {todayPending.length > 0 ? (
                <div className="space-y-1.5 mt-2">
                  {todayPending.map(t => (
                    <div key={t.id} className="flex items-center gap-2 text-xs text-zinc-300 truncate">
                      <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                      <span className="truncate">{t.title}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400">All scheduled exams and goals are clear.</p>
              )}
            </div>
          )}
        </div>

        <div className="relative z-10 flex items-center justify-between pt-3 border-t border-white/[0.08] text-xs">
          <button
            onClick={() => navigate(topExam ? '/exams' : '/tasks')}
            className="text-zinc-300 hover:text-white font-medium flex items-center gap-1 cursor-pointer transition-colors"
          >
            {topExam ? 'View syllabus checklist' : 'Open task board'}
            <ArrowRight className="w-3 h-3" />
          </button>
          <span className="text-zinc-500">StudyFlow</span>
        </div>
      </Card>
    </div>
  );
}
