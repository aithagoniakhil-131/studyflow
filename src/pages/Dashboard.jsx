import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { usePomodoro } from '../context/PomodoroContext';
import { repo } from '../services/repo';
import { useNavigate } from 'react-router-dom';
import { taskService } from '../services/taskService';

import DashboardOverview from '../components/dashboard/DashboardOverview';
import TaskFocusList from '../components/dashboard/TaskFocusList';
import OverdueTasks from '../components/dashboard/OverdueTasks';
import WeeklyStudyChart from '../components/dashboard/WeeklyStudyChart';
import DisciplineCard from '../components/dashboard/DisciplineCard';
import UpcomingPanel from '../components/dashboard/UpcomingPanel';
import MotivationCard from '../components/dashboard/MotivationCard';
import QuickActions from '../components/dashboard/QuickActions';
import RayseBentoHeader from '../components/dashboard/RayseBentoHeader';
import SubjectRingCard from '../components/dashboard/SubjectRingCard';
import PinnedStickiesCard from '../components/dashboard/PinnedStickiesCard';
import GamificationQuestHub from '../components/dashboard/GamificationQuestHub';
import MobileCoolHome from '../components/dashboard/MobileCoolHome';
import { Skeleton } from '../components/ui/Skeleton';
import { getLevelFromXP } from '../services/gamificationEngine';

import {
  calculateTaskProgress,
  calculateWorkload,
  calculateDisciplineScore,
  calculateWeeklyStudyHours,
  getUpcomingExams,
  getUpcomingDeadlines
} from '../services/dashboardCalcs';

export default function Dashboard() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const { startTimer, triggerTaskSound } = usePomodoro();

  // Core Data States
  const [profile, setProfile] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [habits, setHabits] = useState([]);
  const [habitLogs, setHabitLogs] = useState([]);
  const [studySessions, setStudySessions] = useState([]);
  const [exams, setExams] = useState([]);
  const [semesterGoals, setSemesterGoals] = useState([]);
  const [stickies, setStickies] = useState([]);

  // UI States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      
      const today = new Date();
      const endDate = today.toISOString().split('T')[0];
      const fourteenDaysAgo = new Date(today);
      fourteenDaysAgo.setDate(today.getDate() - 13);
      const startDate = fourteenDaysAgo.toISOString().split('T')[0];

      const [profData, tasksData, habitsData, logsData, sessionsData, examsData, goalsData, stickiesData] = await Promise.all([
        repo.profiles.get(user.id),
        repo.tasks.list(user.id),
        repo.habits.list(user.id),
        repo.habitLogs.listForWeek(user.id, startDate, endDate),
        repo.studySessions.list(user.id),
        repo.exams.list(user.id),
        repo.semesterGoals.list(user.id),
        repo.stickyNotes.list(user.id)
      ]);

      setProfile(profData);
      setTasks(tasksData);
      setHabits(habitsData);
      setHabitLogs(logsData);
      setStudySessions(sessionsData);
      setExams(examsData);
      setSemesterGoals(goalsData);
      setStickies(stickiesData);
      setError(null);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError('Unable to load dashboard workspace. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const handleXPEvent = () => {
      fetchData();
    };

    window.addEventListener('studyflow-xp-awarded', handleXPEvent);
    return () => window.removeEventListener('studyflow-xp-awarded', handleXPEvent);
  }, [user]);

  // Handle Task Completion Toggle from Dashboard
  const handleToggleComplete = async (taskId, isCurrentlyCompleted) => {
    try {
      // Sound chime trigger
      if (!isCurrentlyCompleted) {
        triggerTaskSound();
      }

      if (isCurrentlyCompleted) {
        await taskService.uncomplete(taskId);
      } else {
        await taskService.complete(taskId);
      }

      toast.success(isCurrentlyCompleted ? 'Task marked incomplete.' : 'Task completed!');
      
      // Reload calculations & charts in real-time
      await fetchData();
    } catch (e) {
      console.error('Failed to update task completion:', e);
      toast.error('Could not save task status.');
    }
  };

  // Start Focus Session for a Task
  const handleStartFocus = (task) => {
    startTimer(task.id, task.subject);
    toast.success(`Focus timer started for: ${task.title}`);
    navigate('/focus');
  };

  // Trigger empty focus session from chart
  const handleStartGeneralFocus = () => {
    startTimer(null, 'General');
    toast.success('Focus session started.');
    navigate('/focus');
  };

  // 1. Dynamic Greeting
  const getGreeting = () => {
    const hours = new Date().getHours();
    const name = profile?.full_name || user?.email?.split('@')[0] || 'Student';
    
    let timeGreeting = 'Good morning';
    if (hours >= 12 && hours < 17) {
      timeGreeting = 'Good afternoon';
    } else if (hours >= 17) {
      timeGreeting = 'Good evening';
    }
    return `${timeGreeting}, ${name} 👋`;
  };

  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="space-y-2">
          <Skeleton className="w-64 h-8" />
          <Skeleton className="w-48 h-4" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-80" />
            <Skeleton className="h-[280px]" />
          </div>
          <div className="lg:col-span-4 space-y-6">
            <Skeleton className="h-48" />
            <Skeleton className="h-44" />
            <Skeleton className="h-[180px]" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <p className="text-priority-high text-sm font-semibold">{error}</p>
        <button 
          onClick={fetchData} 
          className="px-4 py-2 bg-brand-purple text-white rounded-lg hover:bg-brand-purple-hover text-xs font-semibold cursor-pointer"
        >
          Retry Load
        </button>
      </div>
    );
  }

  // TODAY'S CALCULATIONS
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Task Progress Percentage
  const progress = calculateTaskProgress(tasks, todayStr);

  // 2. Today's Study Time (includes both full and partial focus sessions)
  const todaySessions = studySessions.filter(s => 
    s.started_at && 
    s.started_at.split('T')[0] === todayStr && 
    s.session_type === 'focus' &&
    (s.duration_seconds || 0) >= 10
  );
  const todayStudySeconds = todaySessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);
  const todayStudyHrs = Math.floor(todayStudySeconds / 3600);
  const rawMins = Math.round((todayStudySeconds % 3600) / 60);
  const todayStudyMins = (todayStudyHrs === 0 && todayStudySeconds >= 30 && rawMins === 0) ? 1 : rawMins;
  const studyTimeText = todayStudyHrs > 0 ? `${todayStudyHrs}h ${todayStudyMins}m` : `${todayStudyMins}m`;

  // 3. Current Streak
  const streak = profile?.streak || 0;

  // 4. Discipline Score
  const discipline = calculateDisciplineScore(
    tasks, 
    habits, 
    habitLogs, 
    studySessions, 
    settings?.weekly_focus_target || 10
  );

  // 5. Workload Calculation
  const workload = calculateWorkload(tasks, todayStr);

  // 6. Overdue Tasks (due date has passed, not completed/cancelled)
  const overdueList = tasks.filter(t => 
    t.status !== 'completed' && 
    t.status !== 'cancelled' && 
    t.due_date < todayStr
  );

  // 7. Recharts Weekly study hours
  const weeklyHoursData = calculateWeeklyStudyHours(studySessions);

  // 8. Upcoming deadlines and exams
  const upcomingExamsList = getUpcomingExams(exams);
  const upcomingDeadlinesList = getUpcomingDeadlines(tasks);

  // 9. Generate 14-day history contribution grid counts
  const generate14DayHistory = () => {
    const counts = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      // Completed actions
      const completedTasks = tasks.filter(t => t.status === 'completed' && t.completed_at && t.completed_at.startsWith(dateStr)).length;
      const completedHabits = habitLogs.filter(hl => hl.date === dateStr && hl.completed).length;
      const completedSessions = studySessions.filter(s => s.completed && s.started_at && s.started_at.startsWith(dateStr)).length;

      counts.push(completedTasks + completedHabits + completedSessions);
    }
    return counts;
  };

  const activityHistory = generate14DayHistory();
  const levelInfo = getLevelFromXP(profile?.xp || 0);

  return (
    <div className="space-y-5 md:space-y-6">
      {/* Desktop Top Bento Hero & Overview (>= md) */}
      <div className="hidden md:block space-y-6">
        <RayseBentoHeader
          studyTimeStr={studyTimeText}
          streak={streak}
          levelInfo={levelInfo}
          upcomingExams={upcomingExamsList}
          semesterGoals={semesterGoals}
          tasks={tasks}
        />

        <DashboardOverview 
          progressPct={progress.percentage}
          tasksCount={`${progress.completed}/${progress.total}`}
          studyTimeStr={studyTimeText}
          streakDays={streak}
          semesterStr={`Semester ${profile?.semester || 1}`}
        />
      </div>

      {/* Super Cool Native-Feeling Mobile Home Hero & Big Controls (< md) */}
      <div className="block md:hidden">
        <MobileCoolHome
          userName={profile?.name || user?.email?.split('@')[0] || 'Student'}
          studyTimeStr={studyTimeText}
          progressPct={progress.percentage}
          tasksCount={`${progress.completed}/${progress.total}`}
          pendingCount={tasks.filter(t => t.due_date === todayStr && t.status !== 'completed' && t.status !== 'cancelled').length}
          streak={streak}
          disciplineScore={discipline.score}
          levelInfo={levelInfo}
          upcomingExams={upcomingExamsList}
        />
      </div>

      {/* Gaming Psychology Daily Quests, Rank & Weekly Progress Report */}
      <GamificationQuestHub
        levelInfo={levelInfo}
        streak={streak}
        tasks={tasks}
        habitLogs={habitLogs}
        studySessions={studySessions}
        disciplineScore={discipline.score}
        onQuestClaimed={fetchData}
      />

      {/* Overdue alert block if overdue tasks exist */}
      <OverdueTasks 
        tasks={overdueList} 
        onToggleComplete={handleToggleComplete} 
      />

      {/* Desktop 2-Column Layout (>= lg) */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (col-span 7 or 8 on large screens) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6 text-left">
          {/* Today's Focus Widget */}
          <TaskFocusList 
            tasks={tasks.filter(t => t.due_date === todayStr)}
            onToggleComplete={handleToggleComplete}
            onStartFocus={handleStartFocus}
          />

          {/* Weekly study hours Recharts widget */}
          <WeeklyStudyChart 
            chartData={weeklyHoursData}
            onStartFocus={handleStartGeneralFocus}
          />

          {/* Anime quote motivation card */}
          <MotivationCard />
        </div>

        {/* Right Column (col-span 5 or 4 on large screens) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6 text-left">
          {/* Segmented Subject Distribution Ring Gauge */}
          <SubjectRingCard
            studySessions={studySessions}
            tasks={tasks}
          />

          {/* Pinned Sticky Notes Quick-Glance */}
          <PinnedStickiesCard stickies={stickies} />

          {/* Discipline Score & 14-Day Matrix */}
          <DisciplineCard 
            disciplineScore={discipline.score}
            activityHistory={activityHistory}
          />

          {/* Upcoming deadlines and exams panel */}
          <UpcomingPanel 
            exams={upcomingExamsList}
            tasks={upcomingDeadlinesList}
          />

          {/* Quick Actions (Focus Timer / Add Exam shortcuts) */}
          <QuickActions />
        </div>
      </div>

      {/* Mobile Stack Layout (< lg) */}
      <div className="lg:hidden space-y-5 text-left">
        {/* 1. Today's Focus */}
        <TaskFocusList 
          tasks={tasks.filter(t => t.due_date === todayStr)}
          onToggleComplete={handleToggleComplete}
          onStartFocus={handleStartFocus}
        />

        {/* 2. Subject Ring Gauge */}
        <SubjectRingCard
          studySessions={studySessions}
          tasks={tasks}
        />

        {/* 3. Pinned Sticky Notes */}
        <PinnedStickiesCard stickies={stickies} />

        {/* 4. Weekly Study Graph */}
        <WeeklyStudyChart 
          chartData={weeklyHoursData}
          onStartFocus={handleStartGeneralFocus}
        />

        {/* 5. Upcoming Deadlines & Exams */}
        <UpcomingPanel 
          exams={upcomingExamsList}
          tasks={upcomingDeadlinesList}
        />

        {/* 6. Discipline Score Card */}
        <DisciplineCard 
          disciplineScore={discipline.score}
          activityHistory={activityHistory}
        />

        {/* 7. Motivation & Quick Actions */}
        <MotivationCard />
        <QuickActions />
      </div>
    </div>
  );
}
