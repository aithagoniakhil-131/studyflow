import React from 'react';
import { Card, CardHeader, CardBody } from '../ui/Card';

export default function DisciplineCard({ disciplineScore = 0, activityHistory = [] }) {
  const history = activityHistory.length === 14 
    ? activityHistory 
    : Array(14).fill(0).map((_, idx) => activityHistory[idx] || 0);

  const getDotClass = (count) => {
    if (count === 0) return 'bg-white/[0.05] border border-white/[0.07]';
    if (count === 1) return 'bg-white/30 border border-white/25';
    if (count === 2) return 'bg-white/65 border border-white/50 shadow-[0_0_8px_rgba(255,255,255,0.2)]';
    return 'bg-white border border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]';
  };

  return (
    <Card className="p-0 overflow-hidden">
      <CardHeader className="flex items-center justify-between p-5 pb-3">
        <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-zinc-300">Discipline Score</h3>
          <p className="text-[11px] text-zinc-500 mt-0.5">14-day consistency matrix</p>
        </div>
        <span className="text-2xl font-bold font-display text-white tabular-nums">
          {disciplineScore}<span className="text-xs text-zinc-500 font-normal font-sans">/100</span>
        </span>
      </CardHeader>
      
      <CardBody className="p-5 pt-3 space-y-3">
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-7 gap-2.5">
            {history.slice(0, 7).map((count, idx) => (
              <div
                key={`h1-${idx}`}
                className={`aspect-square rounded-full transition-all duration-300 ${getDotClass(count)}`}
                title={`${count} action${count !== 1 ? 's' : ''} completed`}
              />
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2.5">
            {history.slice(7, 14).map((count, idx) => (
              <div
                key={`h2-${idx}`}
                className={`aspect-square rounded-full transition-all duration-300 ${getDotClass(count)}`}
                title={`${count} action${count !== 1 ? 's' : ''} completed`}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center text-[10px] font-medium text-zinc-500 uppercase tracking-wider pt-1">
          <span>2 Weeks Ago</span>
          <span>Today</span>
        </div>
      </CardBody>
    </Card>
  );
}
