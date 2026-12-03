import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { repo } from '../services/repo';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import AcademicMarkdown from '../components/ai/AcademicMarkdown';
import {
  Plus, Search, Pin, Trash2, StickyNote, FileText,
  Download, Eye, Edit3, Columns, Check, Bold, Heading2,
  List, CheckSquare, Code2, Sigma, Sparkles
} from 'lucide-react';

const STICKY_COLORS = {
  amber: {
    label: 'Amber',
    card: 'bg-amber-500/[0.08] border-amber-400/25 hover:border-amber-400/45',
    dot: 'bg-amber-400',
    badge: 'bg-amber-400/15 text-amber-300 border-amber-400/25'
  },
  indigo: {
    label: 'Cobalt',
    card: 'bg-indigo-500/[0.09] border-indigo-400/25 hover:border-indigo-400/45',
    dot: 'bg-indigo-400',
    badge: 'bg-indigo-400/15 text-indigo-300 border-indigo-400/25'
  },
  emerald: {
    label: 'Emerald',
    card: 'bg-emerald-500/[0.08] border-emerald-400/25 hover:border-emerald-400/45',
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/25'
  },
  rose: {
    label: 'Rose',
    card: 'bg-rose-500/[0.08] border-rose-400/25 hover:border-rose-400/45',
    dot: 'bg-rose-400',
    badge: 'bg-rose-400/15 text-rose-300 border-rose-400/25'
  },
  cyan: {
    label: 'Cyan',
    card: 'bg-cyan-500/[0.08] border-cyan-400/25 hover:border-cyan-400/45',
    dot: 'bg-cyan-400',
    badge: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/25'
  },
  zinc: {
    label: 'Obsidian',
    card: 'bg-white/[0.05] border-white/[0.14] hover:border-white/[0.28]',
    dot: 'bg-white',
    badge: 'bg-white/[0.08] text-zinc-200 border-white/[0.15]'
  }
};

const SUBJECT_OPTIONS = ['General', 'Mathematics', 'Computer Science', 'Programming', 'Physics', 'Chemistry', 'Electronics', 'Research'];

export default function Notes() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') === 'sticky' ? 'sticky' : searchParams.get('tab') === 'notes' ? 'notes' : 'all';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [notes, setNotes] = useState([]);
  const [stickies, setStickies] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');

  // Rich Note Editor State
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [editorMode, setEditorMode] = useState('split'); // 'edit' | 'split' | 'preview'
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubject, setDraftSubject] = useState('General');
  const [draftTags, setDraftTags] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving' | 'dirty'
  const textareaRef = useRef(null);
  const saveTimeoutRef = useRef(null);

  // Sticky Editing State
  const [editingStickyId, setEditingStickyId] = useState(null);
  const [stickyDraft, setStickyDraft] = useState({ title: '', content: '', subject: 'General', color: 'amber' });

  const loadWorkspace = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const [notesList, stickiesList] = await Promise.all([
        repo.notes.list(user.id),
        repo.stickyNotes.list(user.id)
      ]);
      setNotes(notesList);
      setStickies(stickiesList);
      if (notesList.length > 0 && !selectedNoteId) {
        selectNote(notesList[0]);
      }
    } catch (e) {
      console.error('Failed to load notes workspace:', e);
      toast.error('Could not load notes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [user]);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'sticky' || t === 'notes' || t === 'all') {
      setActiveTab(t);
    }
  }, [searchParams]);

  const selectNote = (note) => {
    if (!note) return;
    setSelectedNoteId(note.id);
    setDraftTitle(note.title || '');
    setDraftSubject(note.subject || 'General');
    setDraftTags(Array.isArray(note.tags) ? note.tags.join(', ') : '');
    setDraftContent(note.content || '');
    setSaveState('saved');
  };

  // Auto-save rich note when draft changes
  useEffect(() => {
    if (!selectedNoteId) return;
    const currentNote = notes.find(n => n.id === selectedNoteId);
    if (!currentNote) return;

    const currentTagsStr = Array.isArray(currentNote.tags) ? currentNote.tags.join(', ') : '';
    const hasChanged =
      draftTitle !== (currentNote.title || '') ||
      draftSubject !== (currentNote.subject || 'General') ||
      draftTags !== currentTagsStr ||
      draftContent !== (currentNote.content || '');

    if (!hasChanged) return;

    setSaveState('dirty');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        setSaveState('saving');
        const parsedTags = draftTags
          .split(',')
          .map(t => t.trim())
          .filter(Boolean);
        const updated = await repo.notes.update(selectedNoteId, {
          title: draftTitle.trim() || 'Untitled Note',
          subject: draftSubject,
          tags: parsedTags,
          content: draftContent
        });
        if (updated) {
          setNotes(prev => prev.map(n => (n.id === selectedNoteId ? updated : n)));
        }
        setSaveState('saved');
      } catch (err) {
        console.error('Auto-save failed:', err);
        setSaveState('dirty');
      }
    }, 550);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [draftTitle, draftSubject, draftTags, draftContent, selectedNoteId]);

  const handleCreateNote = async () => {
    if (!user) return;
    try {
      const created = await repo.notes.create(user.id, {
        title: 'Untitled Study Note',
        subject: subjectFilter !== 'all' ? subjectFilter : 'General',
        tags: [],
        pinned: false,
        content: '# New Study Note\n\nStart capturing key concepts, formulas, or lecture takeaways...\n'
      });
      setNotes(prev => [created, ...prev]);
      selectNote(created);
      if (activeTab === 'sticky') setActiveTab('notes');
      toast.success('Created new note');
    } catch (e) {
      console.error(e);
      toast.error('Failed to create note.');
    }
  };

  const handleToggleNotePin = async (note, e) => {
    if (e) e.stopPropagation();
    try {
      const updated = await repo.notes.update(note.id, { pinned: !note.pinned });
      setNotes(prev =>
        prev
          .map(n => (n.id === note.id ? updated : n))
          .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || new Date(b.updated_at) - new Date(a.updated_at))
      );
      toast.success(updated.pinned ? 'Note pinned to top' : 'Note unpinned');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await repo.notes.delete(noteId);
      const remaining = notes.filter(n => n.id !== noteId);
      setNotes(remaining);
      if (selectedNoteId === noteId) {
        if (remaining.length > 0) {
          selectNote(remaining[0]);
        } else {
          setSelectedNoteId(null);
          setDraftTitle('');
          setDraftContent('');
        }
      }
      toast.success('Note deleted');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete note.');
    }
  };

  const handleExportMarkdown = () => {
    if (!selectedNoteId) return;
    const blob = new Blob([`# ${draftTitle}\n\n${draftContent}`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(draftTitle || 'study-note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported Markdown file');
  };

  const insertSnippet = (before, after = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draftContent.slice(start, end);
    const next = draftContent.slice(0, start) + before + selected + after + draftContent.slice(end);
    setDraftContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  };

  // Sticky Note Handlers
  const handleCreateSticky = async (color = 'amber') => {
    if (!user) return;
    try {
      const created = await repo.stickyNotes.create(user.id, {
        title: 'Quick Reminder',
        content: 'Write a quick formula, checklist, or reminder...',
        color,
        subject: subjectFilter !== 'all' ? subjectFilter : 'General',
        pinned: false
      });
      setStickies(prev => [created, ...prev]);
      setEditingStickyId(created.id);
      setStickyDraft({
        title: created.title,
        content: created.content,
        subject: created.subject,
        color: created.color
      });
      if (activeTab === 'notes') setActiveTab('sticky');
      toast.success('Sticky note added');
    } catch (e) {
      console.error(e);
      toast.error('Failed to create sticky note.');
    }
  };

  const handleStartEditSticky = (sticky) => {
    setEditingStickyId(sticky.id);
    setStickyDraft({
      title: sticky.title || '',
      content: sticky.content || '',
      subject: sticky.subject || 'General',
      color: sticky.color || 'amber'
    });
  };

  const handleSaveSticky = async (id) => {
    try {
      const updated = await repo.stickyNotes.update(id, {
        title: stickyDraft.title.trim() || 'Quick Note',
        content: stickyDraft.content,
        subject: stickyDraft.subject,
        color: stickyDraft.color
      });
      setStickies(prev => prev.map(s => (s.id === id ? updated : s)));
      setEditingStickyId(null);
      toast.success('Sticky note saved');
    } catch (err) {
      console.error(err);
      toast.error('Could not save sticky note.');
    }
  };

  const handleChangeStickyColor = async (sticky, color) => {
    try {
      const updated = await repo.stickyNotes.update(sticky.id, { color });
      setStickies(prev => prev.map(s => (s.id === sticky.id ? updated : s)));
      if (editingStickyId === sticky.id) {
        setStickyDraft(prev => ({ ...prev, color }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStickyPin = async (sticky) => {
    try {
      const updated = await repo.stickyNotes.update(sticky.id, { pinned: !sticky.pinned });
      setStickies(prev =>
        prev
          .map(s => (s.id === sticky.id ? updated : s))
          .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || new Date(b.updated_at) - new Date(a.updated_at))
      );
      toast.success(updated.pinned ? 'Pinned to Dashboard & Top' : 'Unpinned sticky note');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSticky = async (id) => {
    try {
      await repo.stickyNotes.delete(id);
      setStickies(prev => prev.filter(s => s.id !== id));
      if (editingStickyId === id) setEditingStickyId(null);
      toast.success('Sticky note removed');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete sticky note.');
    }
  };

  // Filtered Lists
  const filteredStickies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stickies.filter(s => {
      const matchSubject = subjectFilter === 'all' || s.subject === subjectFilter;
      const matchQuery =
        !q ||
        (s.title || '').toLowerCase().includes(q) ||
        (s.content || '').toLowerCase().includes(q) ||
        (s.subject || '').toLowerCase().includes(q);
      return matchSubject && matchQuery;
    });
  }, [stickies, searchQuery, subjectFilter]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter(n => {
      const matchSubject = subjectFilter === 'all' || n.subject === subjectFilter;
      const matchQuery =
        !q ||
        (n.title || '').toLowerCase().includes(q) ||
        (n.content || '').toLowerCase().includes(q) ||
        (n.subject || '').toLowerCase().includes(q) ||
        (n.tags || []).some(t => t.toLowerCase().includes(q));
      return matchSubject && matchQuery;
    });
  }, [notes, searchQuery, subjectFilter]);

  const availableSubjects = useMemo(() => {
    const set = new Set(SUBJECT_OPTIONS);
    notes.forEach(n => n.subject && set.add(n.subject));
    stickies.forEach(s => s.subject && set.add(s.subject));
    return Array.from(set);
  }, [notes, stickies]);

  const selectedNote = notes.find(n => n.id === selectedNoteId) || null;
  const wordCount = draftContent.trim() ? draftContent.trim().split(/\s+/).length : 0;

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'all' ? {} : { tab });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="w-64 h-9" />
          <Skeleton className="w-48 h-9" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
        <Skeleton className="h-[440px]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-white">
              Notes & Sticky Board
            </h1>
            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.09] text-zinc-300 tabular-nums">
              {notes.length} Notes • {stickies.length} Stickies
            </span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            Capture fast sticky reminders and write structured Markdown + LaTeX study notebooks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented View Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            {[
              { id: 'all', label: 'All' },
              { id: 'notes', label: 'Notes' },
              { id: 'sticky', label: 'Sticky Board' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => switchTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white/[0.12] text-white shadow-sm border border-white/[0.12]'
                    : 'text-zinc-400 hover:text-white border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleCreateSticky('amber')}
            className="rounded-xl py-2 px-3.5 text-xs"
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-300" />
            New Sticky
          </Button>

          <Button
            variant="rayse"
            size="sm"
            onClick={handleCreateNote}
            className="rounded-xl py-2 px-3.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            New Note
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, formulas, sticky reminders, tags..."
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/[0.22] transition-all"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-white/[0.22] cursor-pointer"
        >
          <option value="all" className="bg-zinc-950">All Subjects</option>
          {availableSubjects.map(sub => (
            <option key={sub} value={sub} className="bg-zinc-950">{sub}</option>
          ))}
        </select>
      </div>

      {/* SECTION 1: STICKY NOTES BOARD */}
      {(activeTab === 'all' || activeTab === 'sticky') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-amber-300" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                Sticky Notes Board
              </h2>
              <span className="text-[11px] text-zinc-500">
                ({filteredStickies.filter(s => s.pinned).length} pinned to Dashboard)
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5">
              <span className="text-[11px] text-zinc-500 mr-1">Quick add:</span>
              {Object.entries(STICKY_COLORS).map(([key, cfg]) => (
                <button
                  key={key}
                  onClick={() => handleCreateSticky(key)}
                  title={`New ${cfg.label} Sticky`}
                  className={`w-4 h-4 rounded-full ${cfg.dot} opacity-80 hover:opacity-100 hover:scale-110 transition-all cursor-pointer ring-1 ring-white/20`}
                />
              ))}
            </div>
          </div>

          {filteredStickies.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-xs text-zinc-400 mb-3">No sticky notes yet. Pin quick reminders, formulas, or exam checklists here.</p>
              <Button variant="secondary" size="sm" onClick={() => handleCreateSticky('amber')}>
                <Plus className="w-3.5 h-3.5" /> Add First Sticky Note
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredStickies.map(sticky => {
                const theme = STICKY_COLORS[sticky.color] || STICKY_COLORS.amber;
                const isEditing = editingStickyId === sticky.id;

                return (
                  <div
                    key={sticky.id}
                    className={`rounded-2xl border p-4 backdrop-blur-xl transition-all duration-200 flex flex-col justify-between min-h-[188px] shadow-[0_12px_30px_-14px_rgba(0,0,0,0.7)] ${theme.card}`}
                  >
                    {isEditing ? (
                      <div className="space-y-2.5 flex-1 flex flex-col">
                        <input
                          type="text"
                          value={stickyDraft.title}
                          onChange={(e) => setStickyDraft(prev => ({ ...prev, title: e.target.value }))}
                          placeholder="Sticky title..."
                          className="w-full bg-black/25 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-white/30"
                        />
                        <textarea
                          value={stickyDraft.content}
                          onChange={(e) => setStickyDraft(prev => ({ ...prev, content: e.target.value }))}
                          rows={4}
                          placeholder="Write quick note..."
                          className="w-full flex-1 bg-black/25 border border-white/10 rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-white/30 resize-none leading-relaxed"
                        />
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            value={stickyDraft.subject}
                            onChange={(e) => setStickyDraft(prev => ({ ...prev, subject: e.target.value }))}
                            className="bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-zinc-300 focus:outline-none"
                          >
                            {availableSubjects.map(sub => (
                              <option key={sub} value={sub} className="bg-zinc-950">{sub}</option>
                            ))}
                          </select>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setEditingStickyId(null)}
                              className="px-2.5 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSaveSticky(sticky.id)}
                              className="px-2.5 py-1 rounded-lg bg-white text-zinc-950 text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:bg-zinc-200"
                            >
                              <Check className="w-3 h-3" /> Save
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-2.5">
                            <div className="min-w-0">
                              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${theme.badge}`}>
                                {sticky.subject || 'General'}
                              </span>
                              <h3
                                onClick={() => handleStartEditSticky(sticky)}
                                className="text-base font-bold text-white mt-2 truncate cursor-pointer hover:underline"
                              >
                                {sticky.title}
                              </h3>
                            </div>
                            <button
                              onClick={() => handleToggleStickyPin(sticky)}
                              title={sticky.pinned ? 'Unpin' : 'Pin to Dashboard'}
                              className={`p-1.5 rounded-lg border transition-all cursor-pointer flex-shrink-0 ${
                                sticky.pinned
                                  ? 'bg-white text-zinc-950 border-white shadow-sm'
                                  : 'bg-black/20 border-white/10 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p
                            onClick={() => handleStartEditSticky(sticky)}
                            className="text-sm text-zinc-200/90 whitespace-pre-wrap leading-relaxed cursor-pointer line-clamp-5"
                          >
                            {sticky.content || 'Click to add content...'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/[0.08]">
                          {/* Color Swatches */}
                          <div className="flex items-center gap-1.5">
                            {Object.entries(STICKY_COLORS).map(([cKey, cCfg]) => (
                              <button
                                key={cKey}
                                onClick={() => handleChangeStickyColor(sticky, cKey)}
                                title={cCfg.label}
                                className={`w-3 h-3 rounded-full ${cCfg.dot} cursor-pointer transition-transform ${
                                  sticky.color === cKey ? 'scale-125 ring-2 ring-white/80' : 'opacity-50 hover:opacity-100'
                                }`}
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleStartEditSticky(sticky)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-black/25 transition-colors cursor-pointer"
                              title="Edit sticky"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSticky(sticky.id)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Delete sticky"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: STRUCTURED STUDY NOTES */}
      {(activeTab === 'all' || activeTab === 'notes') && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-300" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Study Notebooks
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left Sidebar: Notes List */}
            <Card className="lg:col-span-4 flex flex-col max-h-[600px] overflow-hidden">
              <div className="p-3.5 border-b border-white/[0.06] flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300">
                  All Notes ({filteredNotes.length})
                </span>
                <button
                  onClick={handleCreateNote}
                  className="text-[11px] font-semibold text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.1] px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
                {filteredNotes.length === 0 ? (
                  <div className="p-8 text-center text-xs text-zinc-500">
                    No matching notes. Click "+ New Note" to start writing.
                  </div>
                ) : (
                  filteredNotes.map(note => {
                    const isSelected = selectedNoteId === note.id;
                    return (
                      <div
                        key={note.id}
                        onClick={() => selectNote(note)}
                        className={`p-3.5 cursor-pointer transition-all group ${
                          isSelected
                            ? 'bg-white/[0.09] border-l-2 border-l-white'
                            : 'hover:bg-white/[0.04] border-l-2 border-l-transparent'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {note.title || 'Untitled Note'}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-medium px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                                {note.subject || 'General'}
                              </span>
                              <span className="text-xs text-zinc-500">
                                {new Date(note.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={(e) => handleToggleNotePin(note, e)}
                            className={`p-1 rounded-md transition-colors cursor-pointer ${
                              note.pinned ? 'text-amber-300' : 'text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-zinc-300'
                            }`}
                            title={note.pinned ? 'Unpin note' : 'Pin note'}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-zinc-400 line-clamp-2 mt-2 leading-relaxed">
                          {(note.content || '').replace(/[#*`$>]/g, '').slice(0, 110) || 'Empty note...'}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>

            {/* Right Pane: Distraction-Free Markdown + LaTeX Editor */}
            <Card className="lg:col-span-8 flex flex-col min-h-[540px] max-h-[600px] overflow-hidden">
              {!selectedNote ? (
                <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
                  <Sparkles className="w-8 h-8 text-zinc-500" />
                  <p className="text-sm font-medium text-zinc-300">Select a note or create a new study notebook</p>
                  <Button variant="rayse" size="sm" onClick={handleCreateNote}>
                    <Plus className="w-4 h-4" /> Create Note
                  </Button>
                </div>
              ) : (
                <>
                  {/* Editor Metadata Top Bar */}
                  <div className="p-4 border-b border-white/[0.06] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        placeholder="Note title..."
                        className="flex-1 bg-transparent text-lg font-bold font-display text-white focus:outline-none placeholder:text-zinc-600"
                      />

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-[10px] font-medium px-2 py-1 rounded-md bg-white/[0.04] border border-white/[0.06] text-zinc-400">
                          {saveState === 'saving' ? 'Saving...' : saveState === 'dirty' ? 'Unsaved' : 'Saved'}
                        </span>

                        <div className="flex items-center p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                          {[
                            { id: 'edit', icon: Edit3, title: 'Editor' },
                            { id: 'split', icon: Columns, title: 'Split View' },
                            { id: 'preview', icon: Eye, title: 'Preview' }
                          ].map(m => {
                            const Icon = m.icon;
                            return (
                              <button
                                key={m.id}
                                onClick={() => setEditorMode(m.id)}
                                title={m.title}
                                className={`p-1.5 rounded-md transition-all cursor-pointer ${
                                  editorMode === m.id ? 'bg-white/[0.14] text-white' : 'text-zinc-400 hover:text-white'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </button>
                            );
                          })}
                        </div>

                        <button
                          onClick={handleExportMarkdown}
                          title="Export as Markdown (.md)"
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDeleteNote(selectedNote.id)}
                          title="Delete Note"
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/30 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Subject, Tags & Formatting Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={draftSubject}
                          onChange={(e) => setDraftSubject(e.target.value)}
                          className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-2.5 py-1 text-[11px] text-zinc-200 focus:outline-none cursor-pointer"
                        >
                          {availableSubjects.map(sub => (
                            <option key={sub} value={sub} className="bg-zinc-950">{sub}</option>
                          ))}
                        </select>

                        <input
                          type="text"
                          value={draftTags}
                          onChange={(e) => setDraftTags(e.target.value)}
                          placeholder="Tags (comma separated)..."
                          className="bg-white/[0.04] border border-white/[0.08] rounded-lg px-2.5 py-1 text-[11px] text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-white/20 w-44"
                        />
                      </div>

                      {editorMode !== 'preview' && (
                        <div className="flex items-center gap-1">
                          <button onClick={() => insertSnippet('## ', '')} title="Heading" className="p-1.5 rounded-md hover:bg-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"><Heading2 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => insertSnippet('**', '**')} title="Bold" className="p-1.5 rounded-md hover:bg-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"><Bold className="w-3.5 h-3.5" /></button>
                          <button onClick={() => insertSnippet('- ', '')} title="Bullet List" className="p-1.5 rounded-md hover:bg-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"><List className="w-3.5 h-3.5" /></button>
                          <button onClick={() => insertSnippet('- [ ] ', '')} title="Checklist" className="p-1.5 rounded-md hover:bg-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"><CheckSquare className="w-3.5 h-3.5" /></button>
                          <button onClick={() => insertSnippet('\n```\n', '\n```\n')} title="Code Block" className="p-1.5 rounded-md hover:bg-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"><Code2 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => insertSnippet('\n$$\n', '\n$$\n')} title="LaTeX Equation" className="p-1.5 rounded-md hover:bg-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"><Sigma className="w-3.5 h-3.5" /></button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Editor / Preview Body */}
                  <div className={`flex-1 grid overflow-hidden ${editorMode === 'split' ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/[0.06]' : 'grid-cols-1'}`}>
                    {editorMode !== 'preview' && (
                      <textarea
                        ref={textareaRef}
                        value={draftContent}
                        onChange={(e) => setDraftContent(e.target.value)}
                        placeholder="Write Markdown notes, code snippets, or LaTeX math ($...$ / $$...$$)..."
                        className="w-full h-full min-h-[300px] bg-transparent p-5 text-sm font-mono text-zinc-200 placeholder:text-zinc-600 focus:outline-none resize-none leading-relaxed overflow-y-auto"
                      />
                    )}
                    {editorMode !== 'edit' && (
                      <div className="p-4 overflow-y-auto bg-white/[0.015] text-sm">
                        {draftContent.trim() ? (
                          <AcademicMarkdown content={draftContent} />
                        ) : (
                          <p className="text-xs text-zinc-500 italic">Nothing to preview yet.</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Footer Status */}
                  <div className="px-4 py-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Markdown & KaTeX LaTeX supported</span>
                    <span className="tabular-nums">{wordCount} words • {draftContent.length} chars</span>
                  </div>
                </>
              )}
            </Card>
          </div>
        </section>
      )}
    </div>
  );
}
