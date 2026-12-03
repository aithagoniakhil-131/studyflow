import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { repo } from '../services/repo';
import { calculateDisciplineScore, calculateSubjectStudyDistribution } from '../services/dashboardCalcs';
import { calculateHabitStreak } from '../services/habitService';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import { Timer, CheckSquare, Flame, Award, TrendingUp, BookOpen } from 'lucide-react';

const BAR_COLORS = [
  { bg: 'bg-sky-400', hex: '#38BDF8' },
  { bg: 'bg-indigo-400', hex: '#818CF8' },
  { bg: 'bg-emerald-400', hex: '#34D399' },
  { bg: 'bg-amber-400', hex: '#FBBF24' },
  { bg: 'bg-rose-400', hex: '#FB7185' },
  { bg: 'bg-purple-400', hex: '#C084FC' }
];

export default function Analytics() {
  const { user } = useAuth();
  const { settings } = useSettings();

  const [viewTab, setViewTab] = useState('overview'); // 'overview' | 'insights'
  const [rangeDays, setRangeDays] = useState(30); // 7 | 30 | 9999

  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [habits, setHabits] = useState([]);
  const [habitLogs, setHabitLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      if (!user) return;
      try {
        setLoading(true);
        const today = new Date();
        const endStr = today.toISOString().split('T')[0];
        const ninetyAgo = new Date(today);
        ninetyAgo.setDate(today.getDate() - 90);
        const startStr = ninetyAgo.toISOString().split('T')[0];

        const [tasksData, sessionsData, habitsData, logsData] = await Promise.all([
          repo.tasks.list(user.id),
          repo.studySessions.list(user.id),
          repo.habits.list(user.id),
          repo.habitLogs.listForWeek(user.id, startStr, endStr)
        ]);
        setTasks(tasksData);
        setSessions(sessionsData);
        setHabits(habitsData);
        setHabitLogs(logsData);
      } catch (e) {
        console.error('Failed to load analytics:', e);
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, [user]);

  const cutoffDateStr = useMemo(() => {
    if (rangeDays >= 9000) return '1970-01-01';
    const d = new Date();
    d.setDate(d.getDate() - rangeDays);
    return d.toISOString().split('T')[0];
  }, [rangeDays]);

  const filteredSessions = useMemo(
    () => sessions.filter(s => s.session_type === 'focus' && (!s.started_at || s.started_at.split('T')[0] >= cutoffDateStr)),
    [sessions, cutoffDateStr]
  );

  const filteredTasks = useMemo(
    () => tasks.filter(t => t.status !== 'cancelled' && (!t.due_date || t.due_date >= cutoffDateStr)),
    [tasks, cutoffDateStr]
  );

  const totalFocusSeconds = filteredSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);
  const totalFocusHours = (totalFocusSeconds / 3600).toFixed(1);
  const completedTasksCount = filteredTasks.filter(t => t.status === 'completed').length;
  const totalTasksCount = filteredTasks.length;
  const completionRate = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  const discipline = useMemo(
    () => calculateDisciplineScore(tasks, habits, habitLogs, sessions, settings?.weekly_focus_target || 10),
    [tasks, habits, habitLogs, sessions, settings]
  );

  // Subject Breakdown (combines focus minutes, or falls back to planned task minutes)
  const subjectBreakdown = useMemo(() => {
    const focusDist = calculateSubjectStudyDistribution(filteredSessions);
    if (focusDist.length > 0) {
      const maxMins = Math.max(...focusDist.map(d => d.minutes), 1);
      const totalMins = focusDist.reduce((s, d) => s + d.minutes, 0) || 1;
      return focusDist.map((item, idx) => ({
        ...item,
        pct: Math.round((item.minutes / totalMins) * 100),
        barWidth: Math.max(6, Math.round((item.minutes / maxMins) * 100)),
        color: BAR_COLORS[idx % BAR_COLORS.length]
      }));
    }

    const map = {};
    filteredTasks.forEach(t => {
      const sub = t.subject || 'General';
      map[sub] = (map[sub] || 0) + (Number(t.estimated_minutes) || 30);
    });
    const list = Object.entries(map)
      .map(([subject, minutes]) => {
        const hrs = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return {
          subject,
          minutes,
          display: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
        };
      })
      .sort((a, b) => b.minutes - a.minutes);

    const maxMins = Math.max(...list.map(d => d.minutes), 1);
    const totalMins = list.reduce((s, d) => s + d.minutes, 0) || 1;
    return list.map((item, idx) => ({
      ...item,
      pct: Math.round((item.minutes / totalMins) * 100),
      barWidth: Math.max(6, Math.round((item.minutes / maxMins) * 100)),
      color: BAR_COLORS[idx % BAR_COLORS.length]
    }));
  }, [filteredSessions, filteredTasks]);

  // 14-day Daily Focus Trend for Insights
  const trendData = useMemo(() => {
    const data = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayMins = sessions
        .filter(s => s.session_type === 'focus' && s.started_at && s.started_at.startsWith(dateStr))
        .reduce((sum, s) => sum + Math.round((s.duration_seconds || 0) / 60), 0);
      data.push({
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        minutes: dayMins
      });
    }
    return data;
  }, [sessions]);

  // SVG Donut dimensions
  const ringSize = 196;
  const ringStroke = 18;
  const ringRadius = (ringSize - ringStroke) / 2;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const totalSubjectMinutes = subjectBreakdown.reduce((s, x) => s + x.minutes, 0) || 1;
  let ringOffset = 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="w-64 h-9" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-7 h-80" />
          <Skeleton className="lg:col-span-5 h-80" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-white">
            Academic Analytics
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Deep breakdown of your study time, subject allocation, and execution consistency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Tabs (Overview / Insights like Rayse Finance) */}
          <div className="flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'insights', label: 'Insights' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setViewTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  viewTab === tab.id
                    ? 'bg-white/[0.12] text-white border border-white/[0.12]'
                    : 'text-zinc-400 hover:text-white border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Period Filter */}
          <select
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-zinc-200 focus:outline-none cursor-pointer"
          >
            <option value={7} className="bg-zinc-950">Last 7 Days</option>
            <option value={30} className="bg-zinc-950">Last 30 Days</option>
            <option value={9999} className="bg-zinc-950">All Time</option>
          </select>
        </div>
      </div>

      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-0">
          <CardBody className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span>Focus Time</span>
              <Timer className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-display text-white tabular-nums">
              {totalFocusHours}h
            </div>
            <div className="text-xs text-zinc-500">{filteredSessions.length} completed sessions</div>
          </CardBody>
        </Card>

        <Card className="p-0">
          <CardBody className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span>Tasks Completed</span>
              <CheckSquare className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-display text-white tabular-nums">
              {completedTasksCount}/{totalTasksCount}
            </div>
            <div className="text-xs text-zinc-500">{completionRate}% completion rate</div>
          </CardBody>
        </Card>

        <Card className="p-0">
          <CardBody className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span>Habit Consistency</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-display text-white tabular-nums">
              {discipline.habitConsistency}%
            </div>
            <div className="text-xs text-zinc-500">Rolling 14-day adherence</div>
          </CardBody>
        </Card>

        <Card className="p-0">
          <CardBody className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span>Discipline Score</span>
              <Award className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-display text-white tabular-nums">
              {discipline.score}/100
            </div>
            <div className="text-xs text-zinc-500">Weighted study index</div>
          </CardBody>
        </Card>
      </div>

      {viewTab === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Subject Breakdown Thin Neon Bars (matching Rayse Finance Breakdown) */}
          <Card className="lg:col-span-7 p-0 overflow-hidden">
            <CardHeader className="p-5 pb-3">
              <div>
                <h2 className="font-bold text-base font-display text-white">Study Distribution by Subject</h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {filteredSessions.length > 0 ? 'Based on logged focus sessions' : 'Based on planned task workload'}
                </p>
              </div>
              <BookOpen className="w-4 h-4 text-zinc-400" />
            </CardHeader>

            <CardBody className="p-5 space-y-4">
              {subjectBreakdown.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No subjects logged yet. Complete tasks or focus sessions to populate your breakdown.
                </div>
              ) : (
                subjectBreakdown.map(item => (
                  <div key={item.subject} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2.5 font-medium text-zinc-200">
                        <span className={`w-2.5 h-2.5 rounded-full ${item.color.bg}`} />
                        {item.subject}
                      </span>
                      <span className="text-zinc-300 font-semibold tabular-nums">
                        {item.display} <span className="text-zinc-500 font-normal ml-1">({item.pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 bg-white/[0.05] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${item.color.bg}`}
                        style={{ width: `${item.barWidth}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          {/* Right: Sleek Ring Donut Chart */}
          <Card className="lg:col-span-5 p-0 overflow-hidden">
            <CardHeader className="p-5 pb-3">
              <div>
                <h2 className="font-bold text-base font-display text-white">Allocation Ring</h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">Proportional share across subjects</p>
              </div>
            </CardHeader>

            <CardBody className="p-6 flex flex-col items-center justify-center space-y-6">
              {subjectBreakdown.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500">No allocation data available.</div>
              ) : (
                <>
                  <div className="relative" style={{ width: ringSize, height: ringSize }}>
                    <svg width={ringSize} height={ringSize} className="-rotate-90">
                      <circle
                        cx={ringSize / 2}
                        cy={ringSize / 2}
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth={ringStroke}
                      />
                      {subjectBreakdown.slice(0, 6).map((item) => {
                        const pct = item.minutes / totalSubjectMinutes;
                        const gap = subjectBreakdown.length > 1 ? 4 : 0;
                        const dash = Math.max(0, pct * ringCircumference - gap);
                        const offset = -ringOffset;
                        ringOffset += pct * ringCircumference;

                        return (
                          <circle
                            key={item.subject}
                            cx={ringSize / 2}
                            cy={ringSize / 2}
                            r={ringRadius}
                            fill="none"
                            stroke={item.color.hex}
                            strokeWidth={ringStroke}
                            strokeLinecap="round"
                            strokeDasharray={`${dash} ${ringCircumference}`}
                            strokeDashoffset={offset}
                            className="transition-all duration-500"
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-3xl font-bold font-display text-white tabular-nums">
                        {(totalSubjectMinutes / 60).toFixed(1)}h
                      </span>
                      <span className="text-[10px] uppercase tracking-widest text-zinc-400 mt-1">
                        Total Time
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 w-full pt-2 border-t border-white/[0.06]">
                    {subjectBreakdown.slice(0, 6).map(item => (
                      <div key={item.subject} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-zinc-300 truncate pr-2">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.color.bg}`} />
                          <span className="truncate">{item.subject}</span>
                        </span>
                        <span className="text-zinc-400 tabular-nums">{item.pct}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardBody>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 14-Day Focus Trend Area Chart */}
          <Card className="lg:col-span-8 p-0 overflow-hidden">
            <CardHeader className="p-5 pb-3">
              <div>
                <h2 className="font-bold text-base font-display text-white">14-Day Focus Momentum</h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">Daily focused minutes</p>
              </div>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </CardHeader>
            <CardBody className="p-5 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="focusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F8FAFC" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#F8FAFC" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="label" stroke="#71717A" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717A" fontSize={10} tickLine={false} axisLine={false} unit="m" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F1016',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#fff'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="minutes"
                    stroke="#F8FAFC"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#focusAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>

          {/* Habit Leaderboard */}
          <Card className="lg:col-span-4 p-0 overflow-hidden">
            <CardHeader className="p-5 pb-3">
              <h2 className="font-bold text-base font-display text-white">Routine Streaks</h2>
            </CardHeader>
            <CardBody className="p-5 space-y-3">
              {habits.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-8">No habits tracked yet.</p>
              ) : (
                habits.map(h => {
                  const streak = calculateHabitStreak(h, habitLogs);
                  return (
                    <div key={h.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                      <span className="text-xs font-medium text-white truncate pr-2">{h.title}</span>
                      <span className="text-xs font-semibold text-amber-300 tabular-nums flex items-center gap-1 flex-shrink-0">
                        <Flame className="w-3.5 h-3.5" /> {streak}d
                      </span>
                    </div>
                  );
                })
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
