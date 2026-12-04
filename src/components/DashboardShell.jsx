import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { usePomodoro } from '../context/PomodoroContext';
import { repo } from '../services/repo';
import { notificationEngine } from '../services/notificationEngine';
import { sfx } from '../services/sfxEngine';
import { isNativeApp } from '../utils/platform';
import { App as CapacitorApp } from '@capacitor/app';
import { 
  LayoutDashboard, CheckSquare, CalendarDays, CalendarRange, 
  Target, FileText, Library, BarChart3, Compass, Settings, 
  LogOut, Bot, Bell, Search, X, Volume2, VolumeX,
  StickyNote, PanelLeftClose, PanelLeftOpen, Timer, Sparkles, ArrowRight, Radar,
  Smartphone, Download, Flame, ArrowLeft
} from 'lucide-react';
import MobileBottomNav from './navigation/MobileBottomNav';
import MobileMoreSheet from './navigation/MobileMoreSheet';
import MobileAppDownloadModal from './navigation/MobileAppDownloadModal';

export default function DashboardShell({ children }) {
  const { user, profile, logout } = useAuth();
  const { settings, updateSettings } = useSettings();
  const { isActive: timerActive, remainingSeconds, isPaused } = usePomodoro();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const dateStr = new Date().toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric'
  });

  const [notifications, setNotifications] = useState([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [notifPermission, setNotifPermission] = useState(() => notificationEngine.getPermission());
  const nativeApk = isNativeApp();
  const lastBackPressRef = React.useRef(0);

  // Command Search Modal State
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState({ tasks: [], notes: [], stickies: [], exams: [], resources: [] });

  // Fetch notifications & register PWA + Real Reminder Scheduler + Native Back Button
  useEffect(() => {
    notificationEngine.registerServiceWorker();
    notificationEngine.getPermissionAsync().then(setNotifPermission).catch(() => {});

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    const fetchNotifsAndCheckReminders = async () => {
      if (!user) return;
      try {
        const [list, tasksList, examsList] = await Promise.all([
          repo.notifications.list(user.id),
          repo.tasks.list(user.id),
          repo.exams.list(user.id)
        ]);
        setNotifications(list);

        await notificationEngine.checkAndDispatchReminders({
          tasks: tasksList,
          exams: examsList,
          streak: profile?.streak || 0,
          userName: profile?.name || user?.email?.split('@')[0] || 'Student',
          settings,
          onInAppAlert: async (title, message, type) => {
            try {
              const created = await repo.notifications.create(user.id, title, message, type);
              setNotifications(prev => [created, ...prev]);
              toast.info(`${title}: ${message}`);
            } catch {
              // ignore duplicate notification DB errors
            }
          }
        });
      } catch (e) {
        console.error(e);
      }
    };

    fetchNotifsAndCheckReminders();
    const intervalId = setInterval(fetchNotifsAndCheckReminders, 60000);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      clearInterval(intervalId);
    };
  }, [user, profile?.streak, profile?.name, settings]);

  // Native Android Hardware Back Button Handler (prevents abruptly exiting the APK)
  useEffect(() => {
    if (!nativeApk) return;
    let listenerHandle = null;

    const setupBackHandler = async () => {
      try {
        listenerHandle = await CapacitorApp.addListener('backButton', ({ canGoBack }) => {
          if (searchOpen) {
            setSearchOpen(false);
            return;
          }
          if (showNotifPanel) {
            setShowNotifPanel(false);
            return;
          }
          if (showMoreSheet) {
            setShowMoreSheet(false);
            return;
          }
          if (location.pathname !== '/dashboard') {
            if (canGoBack && window.history.length > 1) {
              navigate(-1);
            } else {
              navigate('/dashboard');
            }
            return;
          }

          const now = Date.now();
          if (now - lastBackPressRef.current < 2000) {
            CapacitorApp.exitApp();
          } else {
            lastBackPressRef.current = now;
            toast.info('Tap back again to exit StudyFlow');
          }
        });
      } catch (err) {
        console.warn('Capacitor backButton listener skipped:', err);
      }
    };

    setupBackHandler();
    return () => {
      if (listenerHandle && listenerHandle.remove) {
        listenerHandle.remove();
      }
    };
  }, [nativeApk, location.pathname, searchOpen, showNotifPanel, showMoreSheet, navigate]);

  // Global Cmd/Ctrl + K Shortcut for Command Search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setShowNotifPanel(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Load quick search index when palette opens
  useEffect(() => {
    if (!searchOpen || !user) return;
    const loadSearchData = async () => {
      try {
        const [tasks, notes, stickies, exams, resources] = await Promise.all([
          repo.tasks.list(user.id),
          repo.notes.list(user.id),
          repo.stickyNotes.list(user.id),
          repo.exams.list(user.id),
          repo.resources.list(user.id)
        ]);
        setSearchIndex({ tasks, notes, stickies, exams, resources });
      } catch (e) {
        console.error('Search index load failed:', e);
      }
    };
    loadSearchData();
  }, [searchOpen, user]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const results = [];
    if (!q) {
      return [
        { type: 'Quick Jump', title: 'Notes & Sticky Notes', subtitle: 'Open study notes & sticky board', path: '/notes' },
        { type: 'Quick Jump', title: 'Focus Pomodoro Timer', subtitle: 'Start a deep work session', path: '/focus' },
        { type: 'Quick Jump', title: 'Weekly Planner', subtitle: 'Manage your week schedule', path: '/planner' },
        { type: 'Quick Jump', title: 'Routine & Habits', subtitle: 'Track daily consistency', path: '/habits' },
      ];
    }

    searchIndex.tasks.forEach(t => {
      if ((t.title || '').toLowerCase().includes(q) || (t.subject || '').toLowerCase().includes(q)) {
        results.push({ type: 'Task', title: t.title, subtitle: `${t.subject} • ${t.status}`, path: `/tasks/${t.id}` });
      }
    });
    searchIndex.notes.forEach(n => {
      if ((n.title || '').toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q) || (n.subject || '').toLowerCase().includes(q)) {
        results.push({ type: 'Note', title: n.title, subtitle: n.subject || 'Study Note', path: '/notes' });
      }
    });
    searchIndex.stickies.forEach(s => {
      if ((s.title || '').toLowerCase().includes(q) || (s.content || '').toLowerCase().includes(q)) {
        results.push({ type: 'Sticky', title: s.title, subtitle: s.subject || 'Sticky Note', path: '/notes?tab=sticky' });
      }
    });
    searchIndex.exams.forEach(ex => {
      if ((ex.title || '').toLowerCase().includes(q) || (ex.subject || '').toLowerCase().includes(q)) {
        results.push({ type: 'Exam', title: ex.title, subtitle: `${ex.subject} • ${ex.date}`, path: '/exams' });
      }
    });
    searchIndex.resources.forEach(r => {
      if ((r.title || '').toLowerCase().includes(q) || (r.subject || '').toLowerCase().includes(q)) {
        results.push({ type: 'Resource', title: r.title, subtitle: r.subject, path: '/resources' });
      }
    });

    return results.slice(0, 10);
  }, [searchQuery, searchIndex]);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out successfully.');
    navigate('/login');
  };

  const markNotificationRead = async (id) => {
    try {
      await repo.notifications.markRead(id);
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, read: true } : n)
      );
    } catch (e) {
      console.error(e);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await repo.notifications.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleMute = () => {
    const nextEnabled = !settings.sound_enabled;
    updateSettings({ sound_enabled: nextEnabled });
    if (nextEnabled) sfx.click(true, settings.sound_volume);
    toast.success(settings.sound_enabled ? 'Sounds muted' : 'Sounds enabled');
  };

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      sfx.questClaim();
      toast.success('StudyFlow Mobile App installed!');
    }
    setDeferredPrompt(null);
  };

  const handleEnablePushReminders = async () => {
    sfx.click();
    const perm = await notificationEngine.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      await notificationEngine.sendNativeNotification({
        title: 'StudyFlow Reminders Enabled',
        body: 'You will get real task, exam, and streak notifications on this device.',
        url: '/dashboard'
      });
      toast.success('Real notifications enabled!');
    } else if (perm === 'denied') {
      toast.error('Notifications are blocked in browser settings.');
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const navGroups = [
    {
      label: 'Core',
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'My Tasks', path: '/tasks', icon: CheckSquare },
        { name: 'Weekly Planner', path: '/planner', icon: CalendarRange },
        { name: 'Calendar', path: '/calendar', icon: CalendarDays },
      ]
    },
    {
      label: 'Workspace',
      items: [
        { name: 'Routine', path: '/habits', icon: Target },
        { name: 'Notes & Sticky', path: '/notes', icon: StickyNote, badge: 'New' },
        { name: 'Exams', path: '/exams', icon: FileText },
        { name: 'Resources', path: '/resources', icon: Library },
      ]
    },
    {
      label: 'Insights',
      items: [
        { name: 'Analytics', path: '/analytics', icon: BarChart3 },
        { name: 'AI Updates', path: '/ai-updates', icon: Radar, badge: 'Live' },
        { name: 'Motivation', path: '/motivation', icon: Compass },
        { name: 'AI Assistant', path: '/ai-assistant', icon: Bot },
      ]
    }
  ];

  // Dynamic header welcome/title based on route
  const getHeaderTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') {
      const firstName = profile?.name ? profile.name.split(' ')[0] : '';
      return firstName ? `Hey, ${firstName} 👋` : 'Dashboard';
    }

    const titles = {
      '/tasks': 'My Tasks',
      '/planner': 'Weekly Planner',
      '/calendar': 'Calendar',
      '/habits': 'Routine & Habits',
      '/notes': 'Notes & Sticky Notes',
      '/exams': 'Exam Center',
      '/resources': 'Resources Vault',
      '/analytics': 'Analytics',
      '/ai-updates': 'AI Updates & Learning',
      '/motivation': 'Motivation Gallery',
      '/focus': 'Focus Timer',
      '/ai-assistant': 'AI Assistant',
      '/profile': 'Student Profile',
      '/settings': 'Settings'
    };

    const matchedKey = Object.keys(titles).find(k => path.startsWith(k));
    return matchedKey ? titles[matchedKey] : 'StudyFlow';
  };

  const formatMiniTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="h-[100dvh] md:h-auto md:min-h-screen text-text-primary flex relative selection:bg-white/20 selection:text-white overflow-hidden md:overflow-visible">
      {/* Rayse Ambient Aurora Mesh Background */}
      <div className="rayse-aurora-bg" aria-hidden="true" />

      {/* Frosted Glass Desktop Sidebar */}
      <aside
        className={`relative z-20 hidden md:flex flex-col flex-shrink-0 rayse-sidebar-glass transition-all duration-300 ease-out ${
          sidebarCollapsed ? 'w-[4.75rem]' : 'w-64'
        }`}
      >
        {/* Sidebar Header */}
        <div className={`h-[4.25rem] px-5 flex items-center border-b border-white/[0.06] ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group focus:outline-none"
          >
            <div className="w-8 h-8 rounded-xl bg-white/[0.08] border border-white/[0.14] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] group-hover:bg-white/[0.14] transition-all flex-shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display font-bold text-lg tracking-tight text-white">
                StudyFlow
              </span>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {sidebarCollapsed && (
          <div className="px-3 pt-3 flex justify-center">
            <button
              onClick={() => setSidebarCollapsed(false)}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.06] border border-transparent hover:border-white/[0.08] transition-all cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Categorized Nav Groups */}
        <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          {navGroups.map(group => (
            <div key={group.label} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-3 pb-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-zinc-500 select-none">
                  {group.label}
                </div>
              )}
              {group.items.map(item => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    title={sidebarCollapsed ? item.name : undefined}
                    className={({ isActive }) =>
                      `flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'} py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-white/[0.11] text-white border border-white/[0.14] shadow-[0_4px_16px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)]'
                          : 'text-zinc-400 border border-transparent hover:text-white hover:bg-white/[0.05]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                          {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
                        </span>
                        {!sidebarCollapsed && item.badge && (
                          <span className="text-[0.625rem] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-400/15 text-amber-300 border border-amber-400/25">
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/[0.06] space-y-1.5">
          {/* Quick Sound Mute Toggle */}
          <button
            onClick={toggleMute}
            title="Toggle sound effects"
            className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'} py-2 text-xs text-zinc-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.06] rounded-xl border border-white/[0.06] transition-all cursor-pointer`}
          >
            <span className="flex items-center gap-2 font-medium">
              {settings.sound_enabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5" />}
              {!sidebarCollapsed && <span>Sound</span>}
            </span>
            {!sidebarCollapsed && (
              <span className={`text-[10px] font-semibold uppercase ${settings.sound_enabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                {settings.sound_enabled ? 'ON' : 'OFF'}
              </span>
            )}
          </button>

          <NavLink
            to="/settings"
            title={sidebarCollapsed ? 'Settings' : undefined}
            className={({ isActive }) =>
              `flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-white/[0.11] text-white border border-white/[0.14]'
                  : 'text-zinc-400 border border-transparent hover:text-white hover:bg-white/[0.05]'
              }`
            }
          >
            <Settings className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && <span>Settings</span>}
          </NavLink>

          <button
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-xl text-sm font-medium text-rose-400/90 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer text-left`}
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Floating Obsidian Workspace Container (Locked App Viewport on Mobile so tabs & header stay constant) */}
      <div className="relative z-10 flex-1 flex flex-col h-full md:h-auto md:min-h-[calc(100vh-1.25rem)] md:my-2.5 md:mr-2.5 md:ml-1 md:rounded-2xl md:border md:border-white/[0.08] md:bg-[#090A0F]/82 md:backdrop-blur-2xl md:shadow-[0_24px_70px_rgba(0,0,0,0.75)] overflow-hidden md:overflow-x-hidden">
        {/* Topbar (Constant App Header) */}
        <header className="flex-shrink-0 h-16 md:h-[4.25rem] pt-[env(safe-area-inset-top)] bg-[#090A0F]/85 backdrop-blur-xl border-b border-white/[0.07] flex items-center justify-between px-3.5 sm:px-7 z-30 md:sticky md:top-0 md:rounded-t-2xl">
          {/* Left panel: Universal Back Button on Mobile sub-pages + Title */}
          <div className="flex items-center gap-2.5 text-left min-w-0">
            {location.pathname !== '/dashboard' ? (
              <button
                onClick={() => {
                  sfx.click();
                  if (window.history.length > 1) navigate(-1);
                  else navigate('/dashboard');
                }}
                className="md:hidden w-10 h-10 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.12] flex items-center justify-center text-white flex-shrink-0 active:scale-90 transition-all cursor-pointer"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-white/[0.08] border border-white/[0.14] flex md:hidden items-center justify-center flex-shrink-0">
                <Sparkles className="w-4.5 h-4.5 text-white" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base sm:text-xl md:text-2xl font-bold tracking-tight text-white truncate">
                  {getHeaderTitle()}
                </h2>
                <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-zinc-400 bg-white/[0.04] border border-white/[0.06]">
                  {dateStr}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 sm:hidden truncate leading-none mt-0.5">
                {dateStr}
              </p>
            </div>
          </div>

          {/* Right panel: Active Focus Pill, Command Search, Notifications, Avatar */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            {/* Live Focus Pill when Pomodoro is running */}
            {timerActive && (
              <button
                onClick={() => navigate('/focus')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-mono font-semibold text-white transition-all cursor-pointer"
                title="Open Focus Timer"
              >
                <span className={`w-2 h-2 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`} />
                <Timer className="w-3.5 h-3.5 text-zinc-300" />
                <span className="tabular-nums">{formatMiniTimer(remainingSeconds)}</span>
              </button>
            )}

            {/* Command Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center justify-between gap-4 bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-all cursor-pointer w-56 lg:w-72"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                <span className="truncate">Search tasks, notes...</span>
              </span>
              <kbd className="text-[0.6875rem] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-zinc-400">
                ⌘K
              </kbd>
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="sm:hidden p-2 min-w-[38px] min-h-[38px] rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-300 flex items-center justify-center cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Notification trigger */}
            <div className="relative">
              <button
                onClick={() => setShowNotifPanel(!showNotifPanel)}
                className="p-2 min-w-[38px] min-h-[38px] rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 transition-all relative cursor-pointer active:scale-95 flex items-center justify-center"
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-white text-zinc-950 rounded-full flex items-center justify-center font-bold text-[9px] shadow">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Overlay List */}
              {showNotifPanel && (
                <div className="absolute right-0 mt-3 w-72 sm:w-80 rounded-2xl p-4 z-40 space-y-3 glass-panel animate-fade-in">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Notifications & Reminders</span>
                    <button 
                      onClick={() => setShowNotifPanel(false)}
                      className="text-zinc-400 hover:text-white cursor-pointer p-1"
                      aria-label="Close notifications"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Real Push Notification Opt-in Strip */}
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-300">
                      {notifPermission === 'granted' ? 'Device alerts active' : 'Enable device reminders'}
                    </span>
                    {notifPermission === 'granted' ? (
                      <button
                        onClick={() => notificationEngine.sendNativeNotification({
                          title: '🔥 StudyFlow Test Alert',
                          body: 'Real mobile & desktop reminders are working!',
                          url: '/dashboard'
                        })}
                        className="text-xs font-semibold text-sky-300 hover:underline cursor-pointer"
                      >
                        Test Ping
                      </button>
                    ) : (
                      <button
                        onClick={handleEnablePushReminders}
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 cursor-pointer"
                      >
                        Enable
                      </button>
                    )}
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-zinc-500 text-center py-6">No notifications</p>
                    ) : (
                      notifications.map(notif => (
                        <div 
                          key={notif.id} 
                          className={`p-3 rounded-xl border text-xs relative ${
                            notif.read 
                              ? 'bg-white/[0.02] border-white/[0.05] text-zinc-400' 
                              : 'bg-white/[0.07] border-white/[0.12] text-white'
                          }`}
                        >
                          <div className="font-semibold pr-4">{notif.title}</div>
                          <div className="mt-1 leading-normal text-zinc-400">{notif.message}</div>
                          
                          <div className="mt-2 flex gap-3 text-[10px]">
                            {!notif.read && (
                              <button 
                                onClick={() => markNotificationRead(notif.id)}
                                className="text-white hover:underline cursor-pointer"
                              >
                                Mark read
                              </button>
                            )}
                            <button 
                              onClick={() => deleteNotification(notif.id)}
                              className="text-rose-400 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Neon Highlighted Mobile App Download Button (Hidden inside Native Mobile APK) */}
            {!nativeApk && (
              <button
                onClick={() => {
                  sfx.click();
                  setDownloadModalOpen(true);
                }}
                className="neon-app-btn flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer active:scale-95 transition-all flex-shrink-0"
                aria-label="Download Mobile App from Supabase"
                title="Download StudyFlow Mobile App"
              >
                <Smartphone className="w-4 h-4 text-sky-300" />
                <span className="hidden sm:inline tracking-tight">Download App</span>
                <Download className="w-3.5 h-3.5 text-sky-200 hidden md:inline" />
              </button>
            )}

            {/* Streak Mini Pill */}
            {(profile?.streak || 0) > 0 && (
              <div
                onClick={() => navigate('/habits')}
                className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400/10 border border-amber-400/25 text-xs font-bold text-amber-300 cursor-pointer"
                title="Active Study Streak"
              >
                <Flame className="w-3.5 h-3.5 fill-amber-400/30" />
                <span className="tabular-nums">{profile.streak}d</span>
              </div>
            )}

            {/* Profile Avatar */}
            <div 
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 cursor-pointer group px-2 py-1 rounded-xl hover:bg-white/[0.05] transition-all active:scale-95"
              aria-label="Open profile"
            >
              <div className="w-9 h-9 rounded-full border border-white/[0.14] bg-white/[0.08] overflow-hidden flex items-center justify-center font-bold text-xs text-white uppercase group-hover:border-white/30 transition-all">
                {profile?.name ? profile.name.slice(0, 2) : 'ST'}
              </div>
              <div className="hidden lg:block text-left">
                <div className="text-sm font-semibold text-white leading-tight">
                  {profile?.name || 'Student'}
                </div>
                <div className="text-xs text-zinc-400 leading-tight">
                  Sem {profile?.semester || 1} • {profile?.branch ? profile.branch.split(' ')[0] : 'CSE'}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content Body (keeps header & bottom tabs constant on mobile) */}
        <main className="flex-1 overflow-y-auto overscroll-y-contain md:overflow-visible p-4 sm:p-6 md:p-7 pb-28 md:pb-8 relative max-w-full overflow-x-hidden animate-fade-in">
          {children}
        </main>
      </div>

      {/* Global Command Search Palette */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg glass-panel rounded-2xl overflow-hidden animate-fade-in">
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
              <Search className="w-4 h-4 text-zinc-400 flex-shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, notes, sticky notes, exams, resources..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="text-xs text-zinc-400 hover:text-white px-2 py-0.5 rounded bg-white/[0.06] cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {searchResults.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500">
                  No matches found for "{searchQuery}"
                </div>
              ) : (
                searchResults.map((item, idx) => (
                  <button
                    key={`${item.type}-${idx}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate(item.path);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.07] text-left transition-colors cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{item.title}</div>
                      <div className="text-[11px] text-zinc-400 truncate mt-0.5">{item.subtitle}</div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.08] text-zinc-300">
                        {item.type}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white transition-colors" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation Bar (< 768px) */}
      <MobileBottomNav onOpenMore={() => setShowMoreSheet(true)} />

      {/* Mobile More Features Bottom Sheet */}
      <MobileMoreSheet 
        isOpen={showMoreSheet} 
        onClose={() => setShowMoreSheet(false)}
        settings={settings}
        onToggleMute={toggleMute}
        onLogout={handleLogout}
        onOpenDownloadModal={!nativeApk ? () => setDownloadModalOpen(true) : null}
        onEnableReminders={handleEnablePushReminders}
        notifPermission={notifPermission}
      />

      {/* Mobile App Download Modal (Web only — never rendered inside APK) */}
      {!nativeApk && (
        <MobileAppDownloadModal
          isOpen={downloadModalOpen}
          onClose={() => setDownloadModalOpen(false)}
          deferredPrompt={deferredPrompt}
          onInstallPWA={handleInstallPWA}
        />
      )}
    </div>
  );
}
