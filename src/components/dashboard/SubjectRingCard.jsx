import React from 'react';
import { Card, CardHeader, CardBody } from '../ui/Card';
import { calculateSubjectStudyDistribution } from '../../services/dashboardCalcs';
import { Link } from 'react-router-dom';
import { PieChart } from 'lucide-react';

const RING_PALETTE = ['#F8FAFC', '#60A5FA', '#FBBF24', '#34D399', '#A78BFA', '#F472B6'];

export default function SubjectRingCard({ studySessions = [], tasks = [] }) {
  // Primary: focus sessions by subject; Fallback: task estimated minutes by subject
  let distribution = calculateSubjectStudyDistribution(studySessions);
  let modeLabel = 'Focus Logged';

  if (distribution.length === 0) {
    const taskSubjects = {};
    tasks.forEach(t => {
      if (t.status === 'cancelled') return;
      const mins = Number(t.estimated_minutes) || 30;
      const sub = t.subject || 'General';
      taskSubjects[sub] = (taskSubjects[sub] || 0) + mins;
    });
    distribution = Object.entries(taskSubjects)
      .map(([subject, minutes]) => {
        const hrs = Math.floor(minutes / 60);
        const minsRem = minutes % 60;
        return {
          subject,
          minutes,
          display: hrs > 0 ? `${hrs}h ${minsRem}m` : `${minsRem}m`
        };
      })
      .sort((a, b) => b.minutes - a.minutes);
    modeLabel = 'Planned Workload';
  }

  const topItems = distribution.slice(0, 5);
  const totalMinutes = topItems.reduce((sum, item) => sum + item.minutes, 0);
  const totalHrs = (totalMinutes / 60).toFixed(1);

  // SVG Donut Calculations
  const size = 164;
  const strokeWidth = 15;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <Card className="p-0 overflow-hidden">
      <CardHeader className="p-5 pb-3">
        <div>
          <h3 className="font-bold text-base tracking-tight font-display text-white">Subject Balance</h3>
          <p className="text-[11px] text-zinc-400 mt-0.5">{modeLabel}</p>
        </div>
        <Link
          to="/analytics"
          className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
        >
          Insights →
        </Link>
      </CardHeader>

      <CardBody className="p-5 pt-4">
        {topItems.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <PieChart className="w-7 h-7 text-zinc-600 mx-auto" />
            <p className="text-xs text-zinc-400">Log focus sessions or tasks to see subject breakdown.</p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {/* Concentric Segmented SVG Ring */}
            <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
              <svg width={size} height={size} className="-rotate-90">
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth={strokeWidth}
                />
                {topItems.map((item, idx) => {
                  const pct = totalMinutes > 0 ? item.minutes / totalMinutes : 0;
                  const gap = topItems.length > 1 ? 4 : 0;
                  const segmentLength = Math.max(0, pct * circumference - gap);
                  const strokeDasharray = `${segmentLength} ${circumference}`;
                  const strokeDashoffset = -cumulativeOffset;
                  cumulativeOffset += pct * circumference;

                  return (
                    <circle
                      key={item.subject}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={RING_PALETTE[idx % RING_PALETTE.length]}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-500"
                    />
                  );
                })}
              </svg>

              {/* Center Metric */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-2xl font-bold font-display text-white tabular-nums leading-none">
                  {totalHrs}h
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 mt-1">
                  Total
                </span>
              </div>
            </div>

            {/* Subject Legend */}
            <div className="flex-1 w-full space-y-2.5 min-w-0">
              {topItems.map((item, idx) => {
                const pct = totalMinutes > 0 ? Math.round((item.minutes / totalMinutes) * 100) : 0;
                const color = RING_PALETTE[idx % RING_PALETTE.length];
                return (
                  <div key={item.subject} className="space-y-1">
                    <div className="flex items-center justify-between text-sm gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                        <span className="text-zinc-200 font-medium truncate">{item.subject}</span>
                      </span>
                      <span className="text-zinc-400 tabular-nums text-xs flex-shrink-0">
                        {item.display} • {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
