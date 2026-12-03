import React from 'react';
import { Card, CardBody } from '../ui/Card';
import { Flame, CheckSquare, Timer, Target, GraduationCap } from 'lucide-react';

export default function DashboardOverview({
  progressPct = 0,
  tasksCount = '0/0',
  studyTimeStr = '0m',
  streakDays = 0,
  semesterStr = 'Semester 1'
}) {
  const cards = [
    {
      label: 'Daily Progress',
      value: `${progressPct}%`,
      pct: Math.min(100, progressPct),
      barColor: 'bg-white',
      icon: <Target className="w-4 h-4 text-zinc-300" />,
      sub: 'Today completion'
    },
    {
      label: 'Tasks Done',
      value: tasksCount,
      pct: Math.min(100, progressPct),
      barColor: 'bg-sky-400',
      icon: <CheckSquare className="w-4 h-4 text-sky-400" />,
      sub: 'Scheduled today'
    },
    {
      label: 'Focus Time',
      value: studyTimeStr,
      pct: studyTimeStr !== '0m' ? 75 : 8,
      barColor: 'bg-emerald-400',
      icon: <Timer className="w-4 h-4 text-emerald-400" />,
      sub: 'Logged today'
    },
    {
      label: 'Streak',
      value: `${streakDays}d`,
      pct: Math.min(100, streakDays * 10),
      barColor: 'bg-amber-400',
      icon: <Flame className="w-4 h-4 text-amber-400" />,
      sub: 'Active days'
    },
    {
      label: 'Academic Term',
      value: semesterStr,
      pct: 100,
      barColor: 'bg-indigo-400',
      icon: <GraduationCap className="w-4 h-4 text-indigo-400" />,
      sub: 'Current term'
    }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
      {cards.map((card, idx) => (
        <Card
          key={card.label}
          className={`p-0 overflow-hidden ${idx === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
        >
          <CardBody className="p-4 sm:p-5 flex flex-col justify-between h-[112px] text-left">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-400 uppercase tracking-[0.08em]">
              <span className="truncate pr-1">{card.label}</span>
              {card.icon}
            </div>

            <div className="text-2xl sm:text-[1.65rem] font-bold tracking-tight font-display text-white tabular-nums">
              {card.value}
            </div>

            <div className="space-y-1">
              <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${card.barColor}`}
                  style={{ width: `${Math.max(4, card.pct)}%` }}
                />
              </div>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
