import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardBody } from '../ui/Card';
import { StickyNote, Pin, Plus } from 'lucide-react';

const DOT_MAP = {
  amber: 'bg-amber-400',
  indigo: 'bg-indigo-400',
  emerald: 'bg-emerald-400',
  rose: 'bg-rose-400',
  cyan: 'bg-cyan-400',
  zinc: 'bg-white'
};

export default function PinnedStickiesCard({ stickies = [] }) {
  const pinned = stickies.filter(s => s.pinned);
  const displayList = (pinned.length > 0 ? pinned : stickies).slice(0, 3);

  return (
    <Card className="p-0 overflow-hidden">
      <CardHeader className="p-5 pb-3">
        <div className="flex items-center gap-2">
          <StickyNote className="w-4 h-4 text-amber-300" />
          <h3 className="font-bold text-base tracking-tight font-display text-white">Sticky Notes</h3>
        </div>
        <Link
          to="/notes?tab=sticky"
          className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
        >
          Open Board →
        </Link>
      </CardHeader>

      <CardBody className="p-4 pt-3 space-y-2.5">
        {displayList.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-zinc-400">Pin sticky reminders or formulas to view them here.</p>
            <Link
              to="/notes?tab=sticky"
              className="inline-flex items-center gap-1 text-xs font-medium text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.1] px-3 py-1.5 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Add Sticky Note
            </Link>
          </div>
        ) : (
          displayList.map(sticky => (
            <Link
              key={sticky.id}
              to="/notes?tab=sticky"
              className="block p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] transition-all"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${DOT_MAP[sticky.color] || 'bg-amber-400'}`} />
                  <span className="text-sm font-semibold text-white truncate">{sticky.title}</span>
                </div>
                {sticky.pinned && <Pin className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />}
              </div>
              <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2 whitespace-pre-line leading-relaxed">
                {sticky.content}
              </p>
            </Link>
          ))
        )}
      </CardBody>
    </Card>
  );
}
