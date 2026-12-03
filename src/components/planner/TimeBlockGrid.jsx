import React from 'react';
import { Card } from '../ui/Card';
import { Check, Clock, Play, Plus } from 'lucide-react';

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 08:00 to 22:00

const SUBJECT_BLOCK_STYLES = [
  'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 border-l-emerald-400',
  'bg-indigo-500/15 border-indigo-400/35 text-indigo-200 border-l-indigo-400',
  'bg-amber-500/15 border-amber-400/35 text-amber-200 border-l-amber-400',
  'bg-sky-500/15 border-sky-400/35 text-sky-200 border-l-sky-400',
  'bg-rose-500/15 border-rose-400/35 text-rose-200 border-l-rose-400',
];

function getBlockStyle(subject = '') {
  let hash = 0;
  for (let i = 0; i < subject.length; i++) {
    hash = subject.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SUBJECT_BLOCK_STYLES[Math.abs(hash) % SUBJECT_BLOCK_STYLES.length];
}

function formatHourLabel(h) {
  return `${String(h).padStart(2, '0')}:00`;
}

export default function TimeBlockGrid({
  weekDates = [],
  tasks = [],
  exams = [],
  onToggleComplete,
  onEditTask,
  onStartFocus,
  onAddTask,
  onScheduleToday
}) {
  const formatDateString = (date) => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const todayStr = formatDateString(new Date());

  // Unscheduled / Backlog tasks (pending without due_time or outside this week)
  const backlogTasks = tasks.filter(
    t => t.status !== 'completed' && t.status !== 'cancelled' && !t.due_time
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      {/* Left Rail: To-do / Unscheduled Tasks */}
      <Card className="xl:col-span-3 p-0 overflow-hidden">
        <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">To-Do Queue</h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">Tasks without a time slot</p>
          </div>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 tabular-nums">
            {backlogTasks.length}
          </span>
        </div>

        <div className="p-3 space-y-2 max-h-[560px] overflow-y-auto">
          {backlogTasks.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              All pending tasks have scheduled times.
            </div>
          ) : (
            backlogTasks.map(task => (
              <div
                key={task.id}
                onClick={() => onEditTask(task)}
                className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleComplete(task.id, task.status === 'completed');
                      }}
                      className="w-4 h-4 rounded-full border border-white/25 hover:border-white flex-shrink-0 mt-0.5 flex items-center justify-center cursor-pointer"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">{task.title}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        {task.subject} • {task.due_date || 'No date'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onScheduleToday(task);
                    }}
                    title="Assign 09:00 Today"
                    className="opacity-0 group-hover:opacity-100 text-[10px] font-medium px-2 py-0.5 rounded bg-white/[0.1] text-white hover:bg-white/[0.2] transition-all cursor-pointer flex-shrink-0"
                  >
                    + Block
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Right: 7-Day Hourly Time-Block Grid */}
      <Card className="xl:col-span-9 p-0 overflow-x-auto">
        <div className="min-w-[780px]">
          {/* Day Headers */}
          <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-white/[0.07] bg-white/[0.02]">
            <div className="p-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 flex items-center justify-center">
              Time
            </div>
            {weekDates.map(d => {
              const dStr = formatDateString(d);
              const isToday = dStr === todayStr;
              const dayTasks = tasks.filter(t => t.due_date === dStr && t.status !== 'cancelled');
              const dayExams = exams.filter(e => e.date === dStr);

              return (
                <div
                  key={dStr}
                  className={`p-3 border-l border-white/[0.06] text-center ${
                    isToday ? 'bg-white/[0.05]' : ''
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span className={`text-[11px] font-semibold uppercase tracking-wider ${isToday ? 'text-white' : 'text-zinc-400'}`}>
                      {d.toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <span
                      className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded-md ${
                        isToday ? 'bg-white text-zinc-950' : 'text-zinc-300'
                      }`}
                    >
                      {d.getDate()}
                    </span>
                  </div>

                  {/* Exam / All-day indicators */}
                  {dayExams.map(ex => (
                    <div
                      key={ex.id}
                      className="mt-1.5 px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/30 text-[10px] font-semibold text-rose-200 truncate"
                    >
                      Exam: {ex.title}
                    </div>
                  ))}
                  {dayTasks.filter(t => !t.due_time).slice(0, 2).map(t => (
                    <div
                      key={t.id}
                      onClick={() => onEditTask(t)}
                      className="mt-1 px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.08] text-[10px] text-zinc-300 truncate cursor-pointer hover:bg-white/[0.12]"
                    >
                      {t.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Hourly Rows */}
          <div className="divide-y divide-white/[0.04] max-h-[540px] overflow-y-auto">
            {HOURS.map(hour => (
              <div key={hour} className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] min-h-[54px]">
                <div className="p-2 text-[10px] font-mono text-zinc-500 text-right pr-3 pt-2 select-none">
                  {formatHourLabel(hour)}
                </div>

                {weekDates.map(d => {
                  const dStr = formatDateString(d);
                  const isToday = dStr === todayStr;
                  const hourTasks = tasks.filter(t => {
                    if (t.due_date !== dStr || t.status === 'cancelled' || !t.due_time) return false;
                    const taskHour = parseInt(t.due_time.split(':')[0], 10);
                    return taskHour === hour;
                  });

                  return (
                    <div
                      key={`${dStr}-${hour}`}
                      onClick={() => onAddTask(dStr, `${String(hour).padStart(2, '0')}:00`)}
                      className={`border-l border-white/[0.05] p-1 space-y-1 relative group cursor-pointer transition-colors hover:bg-white/[0.03] ${
                        isToday ? 'bg-white/[0.015]' : ''
                      }`}
                    >
                      {hourTasks.map(task => {
                        const isDone = task.status === 'completed';
                        return (
                          <div
                            key={task.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTask(task);
                            }}
                            className={`rounded-lg border border-l-[3px] px-2 py-1.5 text-[10px] transition-all cursor-pointer ${getBlockStyle(task.subject)} ${
                              isDone ? 'opacity-50 line-through' : 'shadow-sm'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold truncate">{task.title}</span>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onStartFocus(task);
                                  }}
                                  className="p-0.5 rounded hover:bg-white/15"
                                  title="Focus"
                                >
                                  <Play className="w-2.5 h-2.5 fill-current" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleComplete(task.id, isDone);
                                  }}
                                  className="p-0.5 rounded hover:bg-white/15"
                                  title="Toggle complete"
                                >
                                  <Check className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 text-[9px] opacity-80 mt-0.5">
                              <Clock className="w-2.5 h-2.5" />
                              <span>{task.due_time}</span>
                              {task.estimated_minutes > 0 && <span>• {task.estimated_minutes}m</span>}
                            </div>
                          </div>
                        );
                      })}

                      {hourTasks.length === 0 && (
                        <div className="opacity-0 group-hover:opacity-100 flex items-center justify-center h-full text-zinc-600">
                          <Plus className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
