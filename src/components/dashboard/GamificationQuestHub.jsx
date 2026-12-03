import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { awardXP, getDailyQuests, getRankFromLevel } from '../../services/gamificationEngine';
import { sfx } from '../../services/sfxEngine';
import { Card, CardBody } from '../ui/Card';
import { Button } from '../ui/Button';
import {
  Flame, Zap, Trophy, CheckCircle2, Gift, Sparkles, BarChart2, X, ShieldCheck
} from 'lucide-react';

export default function GamificationQuestHub({
  levelInfo = { currentLevel: 1, currentXP: 0, xpToNextLevel: 100, progressPercentage: 0 },
  streak = 0,
  tasks = [],
  habitLogs = [],
  studySessions = [],
  disciplineScore = 0,
  onQuestClaimed
}) {
  const { user } = useAuth();
  const toast = useToast();
  const [claimingId, setClaimingId] = useState(null);
  const [showReport, setShowReport] = useState(false);

  const rank = useMemo(() => getRankFromLevel(levelInfo.currentLevel), [levelInfo.currentLevel]);

  const quests = useMemo(
    () => getDailyQuests({ userId: user?.id, tasks, habitLogs, studySessions }),
    [user?.id, tasks, habitLogs, studySessions]
  );

  const completedQuestsCount = quests.filter(q => q.completed).length;
  const claimableCount = quests.filter(q => q.completed && !q.claimed).length;

  // Weekly Progress Report metrics
  const reportStats = useMemo(() => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const startStr = sevenDaysAgo.toISOString().split('T')[0];

    const weekCompletedTasks = tasks.filter(
      t => t.status === 'completed' && ((t.completed_at && t.completed_at.split('T')[0] >= startStr) || (t.due_date && t.due_date >= startStr))
    ).length;

    const weekFocusSeconds = studySessions
      .filter(s => s.session_type === 'focus' && s.started_at && s.started_at.split('T')[0] >= startStr)
      .reduce((sum, s) => sum + (s.duration_seconds || 0), 0);

    const weekHabitsChecked = habitLogs.filter(l => l.date >= startStr && l.completed).length;

    return {
      weekCompletedTasks,
      weekFocusHours: (weekFocusSeconds / 3600).toFixed(1),
      weekHabitsChecked,
      estimatedWeeklyXP: weekCompletedTasks * 15 + Math.round(weekFocusSeconds / 1500) * 20 + weekHabitsChecked * 10
    };
  }, [tasks, studySessions, habitLogs]);

  const handleClaimQuest = async (quest) => {
    if (!user || !quest.completed || quest.claimed) return;
    try {
      setClaimingId(quest.id);
      const res = await awardXP(user.id, quest.xp, quest.eventKey);
      if (res.awarded) {
        sfx.questClaim();
        toast.success(`Quest Claimed! +${quest.xp} XP`);
        if (onQuestClaimed) await onQuestClaimed();
      }
    } catch (err) {
      console.error('Claim quest error:', err);
      toast.error('Could not claim reward.');
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <>
      <Card className="p-0 overflow-hidden relative">
        <div className="absolute -top-24 right-10 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        <CardBody className="p-5 sm:p-6 space-y-5 relative z-10">
          {/* Top Rank + Streak + Progress Report Trigger */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/[0.16] bg-zinc-900 flex-shrink-0 shadow-lg">
                <img
                  src={rank.art}
                  alt={rank.title}
                  className="w-full h-full object-cover object-top select-none pointer-events-none"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${rank.badgeCls}`}>
                    {rank.title} • Lv {levelInfo.currentLevel}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/10 text-amber-300 border border-amber-400/25 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 fill-amber-400/30" />
                    {streak} Day Streak
                  </span>
                  {claimableCount > 0 && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/30 animate-pulse">
                      {claimableCount} Reward Ready!
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-1.5">
                  Daily Quests: <strong className="text-white">{completedQuestsCount}/{quests.length}</strong> completed • Next rank: {rank.nextRank}
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                sfx.click();
                setShowReport(true);
              }}
              className="rounded-xl px-4 py-2 text-xs self-start md:self-auto"
            >
              <BarChart2 className="w-4 h-4 text-sky-300" />
              Weekly Progress Report
            </Button>
          </div>

          {/* 3 Daily Quests Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {quests.map(quest => (
              <div
                key={quest.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  quest.claimed
                    ? 'bg-emerald-500/[0.06] border-emerald-400/25'
                    : quest.completed
                      ? 'bg-amber-500/[0.08] border-amber-400/35 shadow-[0_0_24px_rgba(251,191,36,0.12)]'
                      : 'bg-white/[0.03] border-white/[0.08]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{quest.title}</span>
                    <span className="text-xs font-bold text-amber-300 bg-amber-400/10 border border-amber-400/25 px-2 py-0.5 rounded-md flex items-center gap-1 flex-shrink-0">
                      <Zap className="w-3 h-3" /> +{quest.xp} XP
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">{quest.description}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Progress</span>
                    <span className="font-semibold text-white tabular-nums">
                      {quest.current}/{quest.target}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        quest.claimed || quest.completed ? 'bg-emerald-400' : 'bg-white'
                      }`}
                      style={{ width: `${quest.pct}%` }}
                    />
                  </div>

                  {quest.claimed ? (
                    <div className="pt-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" /> Claimed Today
                    </div>
                  ) : quest.completed ? (
                    <button
                      onClick={() => handleClaimQuest(quest)}
                      disabled={claimingId === quest.id}
                      className="w-full mt-1 py-2 px-3 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(255,255,255,0.28)] cursor-pointer active:scale-95 transition-all"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {claimingId === quest.id ? 'Claiming...' : `Claim +${quest.xp} XP`}
                    </button>
                  ) : (
                    <div className="pt-1 text-center text-xs text-zinc-500">
                      In Progress
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Weekly Progress Report Modal */}
      {showReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg glass-panel rounded-3xl p-6 space-y-5 relative overflow-hidden text-left">
            <button
              onClick={() => setShowReport(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white cursor-pointer"
              aria-label="Close progress report"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  7-Day Performance
                </span>
                <h3 className="text-xl font-bold font-display text-white">
                  Scholar Progress Report
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-xs text-zinc-400">Tasks Cleared (7d)</div>
                <div className="text-2xl font-bold font-display text-white mt-1 tabular-nums">
                  {reportStats.weekCompletedTasks}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-xs text-zinc-400">Deep Focus (7d)</div>
                <div className="text-2xl font-bold font-display text-sky-300 mt-1 tabular-nums">
                  {reportStats.weekFocusHours}h
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-xs text-zinc-400">Habits Checked (7d)</div>
                <div className="text-2xl font-bold font-display text-emerald-300 mt-1 tabular-nums">
                  {reportStats.weekHabitsChecked}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-xs text-zinc-400">Discipline Index</div>
                <div className="text-2xl font-bold font-display text-amber-300 mt-1 tabular-nums">
                  {disciplineScore}/100
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div className="text-xs text-zinc-300">
                  Estimated Weekly Momentum: <strong className="text-white">~{reportStats.estimatedWeeklyXP} XP</strong> earned across tasks, habits & deep work.
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0" />
            </div>

            <Button
              variant="rayse"
              onClick={() => setShowReport(false)}
              className="w-full py-2.5 rounded-xl text-sm"
            >
              Keep Grinding
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
