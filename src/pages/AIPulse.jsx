import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { repo } from '../services/repo';
import { taskService } from '../services/taskService';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  Radar, Sparkles, ExternalLink, BookOpen, CheckCircle2,
  Clock, Plus, StickyNote, RefreshCw, Globe, FileText, GitBranch, Flame
} from 'lucide-react';

const STORAGE_KEY = 'studyflow_ai_pulse_latest';

const QUICK_TOPICS = [
  { label: "Today's Top AI", value: '' },
  { label: 'AI Agents & MCP', value: 'AI Agents MCP' },
  { label: 'Open-Source LLMs', value: 'Open Source LLM' },
  { label: 'RAG & Retrieval', value: 'RAG Vector Retrieval' },
  { label: 'Multimodal & Vision', value: 'Multimodal Vision Language' },
  { label: 'AI Engineering', value: 'AI Engineering Production' }
];

const RESEARCH_STEPS = [
  'Querying live Hacker News AI discussions...',
  'Scanning latest arXiv cs.AI & cs.LG preprints...',
  'Fetching active open-source AI repositories on GitHub...',
  'Synthesizing quick summaries & what to learn next...'
];

const SOURCE_BADGE = {
  'Hacker News': { icon: Flame, cls: 'bg-amber-400/15 text-amber-300 border-amber-400/25' },
  'arXiv Research': { icon: FileText, cls: 'bg-sky-400/15 text-sky-300 border-sky-400/25' },
  'GitHub': { icon: GitBranch, cls: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/25' }
};

export default function AIPulse() {
  const { user } = useAuth();
  const toast = useToast();

  const [topicInput, setTopicInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [addedTasks, setAddedTasks] = useState({});

  // Cycle research progress messages smoothly while agent works
  useEffect(() => {
    if (!loading) return;
    setStepIndex(0);
    const id = setInterval(() => {
      setStepIndex(prev => (prev < RESEARCH_STEPS.length - 1 ? prev + 1 : prev));
    }, 1500);
    return () => clearInterval(id);
  }, [loading]);

  const handleResearch = async (overrideTopic) => {
    const queryTopic = overrideTopic !== undefined ? overrideTopic : topicInput;
    if (overrideTopic !== undefined) {
      setTopicInput(overrideTopic);
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai-pulse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: queryTopic })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Research failed');
      }

      setResult(data);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // ignore storage quota errors
      }
      toast.success('Live AI brief ready!');
    } catch (err) {
      console.error('AI Pulse error:', err);
      toast.error(err.message || 'Could not fetch live AI updates right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudyTask = async (learnItem, idx) => {
    if (!user) return;
    try {
      const minsMatch = String(learnItem.studyTime || '').match(/\d+/);
      const estimated = minsMatch ? Number(minsMatch[0]) : 45;
      await taskService.create(user.id, {
        title: `Learn: ${learnItem.topic}`,
        description: learnItem.whyItMatters,
        subject: 'AI & ML',
        category: 'Study',
        priority: 'medium',
        due_date: new Date().toISOString().split('T')[0],
        estimated_minutes: estimated
      });
      setAddedTasks(prev => ({ ...prev, [idx]: true }));
      toast.success(`Added "${learnItem.topic}" to My Tasks`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to add study task.');
    }
  };

  const handleSaveBriefToNotes = async () => {
    if (!user || !result?.brief) return;
    try {
      const { brief, topic, researchedAt } = result;
      const lines = [
        `# ${topic} — AI Research Brief`,
        `*Researched on ${new Date(researchedAt).toLocaleString()}*`,
        '',
        `## Executive Summary`,
        ...(brief.executiveSummary || []).map(b => `- ${b}`),
        '',
        `## What to Learn Next`,
        ...(brief.whatToLearn || []).map(w => `- **${w.topic}** (${w.level}, ${w.studyTime}): ${w.whyItMatters}`),
        '',
        `## Sources & Direct Links`,
        ...(brief.curatedUpdates || []).map(u => `- [${u.title}](${u.url}) *(${u.source})* — ${u.summary}`)
      ];
      await repo.notes.create(user.id, {
        title: `AI Pulse: ${topic}`,
        subject: 'AI & ML',
        tags: ['ai-updates', 'research'],
        pinned: false,
        content: lines.join('\n')
      });
      toast.success('Saved full brief to Notes & Sticky!');
    } catch (e) {
      console.error(e);
      toast.error('Failed to save brief to notes.');
    }
  };

  const brief = result?.brief || null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-left">
      {/* Hero / Research Prompt Bar */}
      <Card className="p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/[0.08] border border-white/[0.14] flex items-center justify-center flex-shrink-0">
                <Radar className="w-5 h-5 text-sky-300" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-white">
                    AI Updates & Learning Radar
                  </h1>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/25">
                    Live Research
                  </span>
                </div>
                <p className="text-sm text-zinc-400 mt-1">
                  Click once to let our internal agent research real-time AI news, arXiv papers & GitHub repos, synthesize what to learn, and link directly to full sources.
                </p>
              </div>
            </div>

            {brief && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSaveBriefToNotes}
                className="rounded-xl px-3.5 py-2 text-xs flex-shrink-0"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-300" />
                Save Brief to Notes
              </Button>
            )}
          </div>

          {/* Topic Input & Action Button */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!loading) handleResearch();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Globe className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                disabled={loading}
                placeholder="Optional topic (e.g., AI Agents, RAG, DeepSeek, Vision Models) — leave blank for today's top updates..."
                className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/[0.28] transition-all"
              />
            </div>

            <Button
              type="submit"
              variant="rayse"
              disabled={loading}
              className="rounded-xl px-5 py-3 text-sm flex-shrink-0"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Researching...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{topicInput.trim() ? 'Research Topic' : "Get Today's AI Updates"}</span>
                </>
              )}
            </Button>
          </form>

          {/* Quick Topic Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-zinc-500 mr-1">Quick topics:</span>
            {QUICK_TOPICS.map(qt => (
              <button
                key={qt.label}
                type="button"
                disabled={loading}
                onClick={() => handleResearch(qt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer disabled:opacity-50 ${
                  topicInput === qt.value && result
                    ? 'bg-white/[0.12] border-white/[0.22] text-white'
                    : 'bg-white/[0.03] border-white/[0.08] text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {qt.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Live Agent Research Stepper */}
      {loading && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            <span className="text-sm font-semibold text-white">
              Internal Research Agent is gathering live data...
            </span>
          </div>
          <div className="space-y-2.5 pl-1">
            {RESEARCH_STEPS.map((label, idx) => {
              const isDone = idx < stepIndex;
              const isCurrent = idx === stepIndex;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 text-xs transition-all ${
                    isDone ? 'text-emerald-400' : isCurrent ? 'text-white font-medium' : 'text-zinc-600'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isDone ? 'bg-emerald-400' : isCurrent ? 'bg-white animate-pulse' : 'bg-zinc-700'
                    }`}
                  />
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Initial Empty State */}
      {!loading && !brief && (
        <Card className="p-10 text-center space-y-3">
          <Radar className="w-9 h-9 text-zinc-500 mx-auto" />
          <h2 className="text-lg font-bold font-display text-white">Ready to Brief You on Today's AI</h2>
          <p className="text-sm text-zinc-400 max-w-xl mx-auto">
            Click <strong>Get Today's AI Updates</strong> above (or enter any AI topic) to run live multi-source research across Hacker News, arXiv papers, and GitHub repositories.
          </p>
        </Card>
      )}

      {/* Research Results */}
      {!loading && brief && (
        <div className="space-y-6">
          {/* Executive Summary Card */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  Today's Pulse • {result.topic}
                </span>
                <h2 className="text-lg sm:text-xl font-bold font-display text-white mt-1">
                  {brief.headline}
                </h2>
              </div>
              <span className="text-xs text-zinc-500 flex items-center gap-1.5 flex-shrink-0">
                <Clock className="w-3.5 h-3.5" />
                {new Date(result.researchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            <ul className="space-y-2.5">
              {(brief.executiveSummary || []).map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-zinc-200 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-white mt-2 flex-shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* What to Learn Next */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-300" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
                What You Should Learn Next
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(brief.whatToLearn || []).map((item, idx) => {
                const isAdded = !!addedTasks[idx];
                return (
                  <Card key={idx} className="p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.07] border border-white/[0.1] text-zinc-200">
                          {item.level || 'Intermediate'}
                        </span>
                        <span className="text-xs text-zinc-400 flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" /> {item.studyTime || '45 mins'}
                        </span>
                      </div>
                      <h3 className="text-base font-bold font-display text-white pt-1">
                        {item.topic}
                      </h3>
                      <p className="text-sm text-zinc-400 leading-relaxed">
                        {item.whyItMatters}
                      </p>
                    </div>

                    <button
                      onClick={() => !isAdded && handleAddStudyTask(item, idx)}
                      disabled={isAdded}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                        isAdded
                          ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300 cursor-default'
                          : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/[0.1] text-white'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Added to My Tasks
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" /> Add as Study Task
                        </>
                      )}
                    </button>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Curated Updates with Direct Source Links */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-sky-300" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
                  Live Updates & Direct Sources ({(brief.curatedUpdates || []).length})
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(brief.curatedUpdates || []).map((item, idx) => {
                const badge = SOURCE_BADGE[item.source] || SOURCE_BADGE['Hacker News'];
                const BadgeIcon = badge.icon;
                return (
                  <Card key={idx} className="p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badge.cls}`}>
                          <BadgeIcon className="w-3.5 h-3.5" />
                          {item.source}
                        </span>
                        {item.meta && (
                          <span className="text-xs text-zinc-500 tabular-nums">{item.meta}</span>
                        )}
                      </div>

                      <h3 className="text-base font-bold font-display text-white leading-snug">
                        {item.title}
                      </h3>

                      <p className="text-sm text-zinc-400 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                      <span className="text-xs text-zinc-500 truncate max-w-[60%]">
                        {(() => {
                          try {
                            return new URL(item.url).hostname.replace(/^www\./, '');
                          } catch {
                            return 'External source';
                          }
                        })()}
                      </span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.12] px-3 py-1.5 rounded-lg transition-all"
                      >
                        <span>Read Full Context</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Transparent Resources Used Footer */}
          <Card className="p-5">
            <CardHeader className="p-0 pb-3 mb-3 border-b border-white/[0.06]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Resources Used in This Research Run
              </h3>
              <span className="text-xs text-zinc-500">
                {(result.rawResources || []).length} live items inspected
              </span>
            </CardHeader>
            <CardBody className="p-0 space-y-3">
              <div className="flex flex-wrap gap-2">
                {(result.sourcesChecked || []).map(src => (
                  <span
                    key={src}
                    className="text-xs font-medium px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-zinc-300"
                  >
                    {src}
                  </span>
                ))}
              </div>
              {Array.isArray(result.rawResources) && result.rawResources.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {result.rawResources.map((r, i) => (
                    <a
                      key={i}
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-xs text-zinc-300 hover:text-white transition-colors"
                    >
                      <span className="truncate">
                        <strong className="text-zinc-500 font-medium mr-1.5">[{r.source}]</strong>
                        {r.title}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0 text-zinc-500" />
                    </a>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
