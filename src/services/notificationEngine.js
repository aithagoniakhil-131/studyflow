// Real Mobile (Capacitor LocalNotifications) & Web Notification Reminder Engine
import { LocalNotifications } from '@capacitor/local-notifications';
import { isNativeApp } from '../utils/platform';
import { sfx } from './sfxEngine';

const SENT_REMINDERS_KEY = 'studyflow_sent_reminders_v1';

const hashId = (str) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h % 2000000000) + 100;
};

const EMOTIONAL_COMEBACK_MESSAGES = [
  (name, streak) => ({
    title: `Hey ${name}, we miss you 🥺✨`,
    body: streak > 0
      ? `Your ${streak}-day streak is waiting for you! Just 10 mins right now keeps your dream alive 💪📚`
      : `A small step today builds a huge tomorrow, ${name}! Come finish 1 quick task 🔥🚀`
  }),
  (name) => ({
    title: `Your future self is cheering, ${name} 💙`,
    body: `Don't let today slip away — open StudyFlow, knock out one task, and claim your XP! ⚡🏆`
  }),
  (name) => ({
    title: `Quick study check-in, ${name} 🌱☀️`,
    body: `Consistency beats perfection every single time. Tap to continue your tasks! 📚✨`
  })
];

export const notificationEngine = {
  isSupported: () => {
    if (isNativeApp()) return true;
    return typeof window !== 'undefined' && 'Notification' in window;
  },

  getPermission: () => {
    if (isNativeApp()) {
      return localStorage.getItem('studyflow_native_notif_perm') || 'prompt';
    }
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  },

  getPermissionAsync: async () => {
    if (isNativeApp()) {
      try {
        const res = await LocalNotifications.checkPermissions();
        const mapped = res?.display === 'granted' ? 'granted' : res?.display === 'denied' ? 'denied' : 'prompt';
        localStorage.setItem('studyflow_native_notif_perm', mapped);
        return mapped;
      } catch {
        return 'prompt';
      }
    }
    return notificationEngine.getPermission();
  },

  registerServiceWorker: async () => {
    if (isNativeApp()) return null;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      return reg;
    } catch (err) {
      console.warn('Service worker registration skipped:', err);
      return null;
    }
  },

  requestPermission: async () => {
    if (isNativeApp()) {
      try {
        const res = await LocalNotifications.requestPermissions();
        const mapped = res?.display === 'granted' ? 'granted' : res?.display === 'denied' ? 'denied' : 'prompt';
        localStorage.setItem('studyflow_native_notif_perm', mapped);
        return mapped;
      } catch (err) {
        console.warn('Native LocalNotifications permission error:', err);
        return 'denied';
      }
    }

    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        await notificationEngine.registerServiceWorker();
      }
      return perm;
    } catch {
      return Notification.permission;
    }
  },

  sendNativeNotification: async ({ title, body, tag = 'studyflow-reminder', url = '/dashboard', scheduleAt = null }) => {
    if (isNativeApp()) {
      try {
        const perm = await notificationEngine.getPermissionAsync();
        if (perm !== 'granted') return false;

        if (!scheduleAt) sfx.reminder();
        const fireAt = scheduleAt instanceof Date ? scheduleAt : new Date(Date.now() + 400);

        await LocalNotifications.schedule({
          notifications: [
            {
              id: hashId(tag),
              title,
              body,
              schedule: { at: fireAt, allowWhileIdle: true },
              extra: { url }
            }
          ]
        });
        return true;
      } catch (err) {
        console.warn('Capacitor LocalNotification failed:', err);
        return false;
      }
    }

    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission !== 'granted') return false;

    sfx.reminder();

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body,
            icon: '/favicon.svg',
            badge: '/favicon.svg',
            tag,
            vibrate: [120, 60, 120],
            data: { url }
          });
          return true;
        }
      }

      const notif = new Notification(title, {
        body,
        icon: '/favicon.svg',
        tag
      });
      notif.onclick = () => {
        window.focus();
        notif.close();
      };
      return true;
    } catch (err) {
      console.warn('Web notification failed:', err);
      return false;
    }
  },

  // Schedule a 10-minute early emotional deadline reminder whenever a task has a due_date + due_time
  scheduleTaskEarlyReminder: async (task, userName = 'Champ') => {
    if (!task || !task.due_date || !task.due_time || task.status === 'completed' || task.status === 'cancelled') {
      return false;
    }

    const dueDt = new Date(`${task.due_date}T${task.due_time}:00`);
    if (Number.isNaN(dueDt.getTime())) return false;

    const earlyDt = new Date(dueDt.getTime() - 10 * 60 * 1000);
    if (earlyDt.getTime() <= Date.now()) return false;

    const firstName = (userName || 'Champ').split(' ')[0];
    const title = `⏳ 10 mins left for "${task.title}"!`;
    const body = `Hey ${firstName} 🥺💙 Only 10 mins left before your ${task.subject || 'study'} deadline! Jump in & finish strong — you've got this 🔥📚`;

    return notificationEngine.sendNativeNotification({
      title,
      body,
      tag: `task_early_${task.id}_${task.due_date}_${task.due_time}`,
      url: '/tasks',
      scheduleAt: earlyDt
    });
  },

  // Schedule emotional comeback reminders on native Android so students return to complete tasks
  scheduleComebackReminders: async ({ userName = 'Student', streak = 0, pendingTasksCount = 0 }) => {
    if (!isNativeApp() || pendingTasksCount <= 0) return;
    const perm = await notificationEngine.getPermissionAsync();
    if (perm !== 'granted') return;

    const firstName = (userName || 'Student').split(' ')[0];
    const msg1 = EMOTIONAL_COMEBACK_MESSAGES[0](firstName, streak);
    const msg2 = EMOTIONAL_COMEBACK_MESSAGES[1](firstName, streak);

    // 4 hours from now & tomorrow 9:30 AM
    const inFourHours = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const tomorrowMorning = new Date();
    tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
    tomorrowMorning.setHours(9, 30, 0, 0);

    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 900101,
            title: msg1.title,
            body: msg1.body,
            schedule: { at: inFourHours, allowWhileIdle: true },
            extra: { url: '/tasks' }
          },
          {
            id: 900102,
            title: msg2.title,
            body: msg2.body,
            schedule: { at: tomorrowMorning, allowWhileIdle: true },
            extra: { url: '/dashboard' }
          }
        ]
      });
    } catch (err) {
      console.warn('Could not schedule emotional comeback reminders:', err);
    }
  },

  // Evaluate 10-min early task reminders, exams, and emotional streak reminders
  checkAndDispatchReminders: async ({ tasks = [], exams = [], streak = 0, userName = 'Student', settings = {}, onInAppAlert }) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const firstName = (userName || 'Student').split(' ')[0];
    let sentMap = {};
    try {
      sentMap = JSON.parse(localStorage.getItem(SENT_REMINDERS_KEY) || '{}');
    } catch {
      sentMap = {};
    }

    const markSent = (key) => {
      sentMap[key] = Date.now();
      const entries = Object.entries(sentMap).slice(-60);
      localStorage.setItem(SENT_REMINDERS_KEY, JSON.stringify(Object.fromEntries(entries)));
    };

    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    // 1. 10-minute early task deadline reminder (emotional + emojis)
    if (settings?.notif_tasks !== false) {
      for (const task of tasks) {
        if (task.status === 'completed' || task.status === 'cancelled') continue;
        if (task.due_date !== todayStr || !task.due_time) continue;
        const [hh, mm] = task.due_time.split(':').map(Number);
        if (Number.isNaN(hh) || Number.isNaN(mm)) continue;
        const dueMins = hh * 60 + mm;
        const diff = dueMins - nowMins;
        const key = `task_10m_${task.id}_${todayStr}_${task.due_time}`;

        // Schedule native future alarm if > 10 mins away
        if (isNativeApp() && diff > 10) {
          await notificationEngine.scheduleTaskEarlyReminder(task, firstName);
        }

        // Fire immediately when within 10 minutes before deadline
        if (diff >= 0 && diff <= 10 && !sentMap[key]) {
          markSent(key);
          const title = diff === 0
            ? `⏰ "${task.title}" is due right now!`
            : `⏳ ${diff} min left before "${task.title}"!`;
          const msg = `Hey ${firstName} 🥺💙 Only ${diff} min left for "${task.title}" (${task.subject}). Come knock it out — you've got this! 🔥📚`;
          if (onInAppAlert) onInAppAlert(title, msg, 'warning');
          await notificationEngine.sendNativeNotification({
            title,
            body: msg,
            tag: key,
            url: '/tasks'
          });
        }
      }
    }

    // 2. Exam tomorrow or today reminder
    if (settings?.notif_exams !== false) {
      const tomorrowDate = new Date(now);
      tomorrowDate.setDate(now.getDate() + 1);
      const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

      for (const exam of exams) {
        if (exam.date !== todayStr && exam.date !== tomorrowStr) continue;
        const key = `exam_${exam.id}_${todayStr}`;
        if (!sentMap[key]) {
          markSent(key);
          const whenLabel = exam.date === todayStr ? 'TODAY' : 'Tomorrow';
          const msg = `You've prepared hard, ${firstName} 💪📘 ${exam.title} (${exam.subject}) is ${whenLabel} at ${exam.time || '09:00'}. One quick revision boosts confidence! ✨`;
          if (onInAppAlert) onInAppAlert(`Exam ${whenLabel}: ${exam.title}`, msg, 'warning');
          await notificationEngine.sendNativeNotification({
            title: `📘 Exam ${whenLabel}: ${exam.title} ✨`,
            body: msg,
            tag: key,
            url: '/exams'
          });
        }
      }
    }

    // 3. Evening Streak & Emotional Comeback Reminder
    if (settings?.notif_streak !== false && now.getHours() >= 18) {
      const pendingCount = tasks.filter(t => t.status !== 'completed' && t.status !== 'cancelled').length;
      const hasCompletedToday = tasks.some(t => t.status === 'completed' && t.completed_at && t.completed_at.startsWith(todayStr));
      const key = `streak_emotional_${todayStr}`;
      if (!hasCompletedToday && pendingCount > 0 && !sentMap[key]) {
        markSent(key);
        const emotional = EMOTIONAL_COMEBACK_MESSAGES[0](firstName, streak);
        if (onInAppAlert) onInAppAlert(emotional.title, emotional.body, 'info');
        await notificationEngine.sendNativeNotification({
          title: emotional.title,
          body: emotional.body,
          tag: key,
          url: '/dashboard'
        });
      }
    }

    // 4. Refresh scheduled comeback alerts on native Android
    if (isNativeApp()) {
      const pendingCount = tasks.filter(t => t.status !== 'completed' && t.status !== 'cancelled').length;
      await notificationEngine.scheduleComebackReminders({
        userName: firstName,
        streak,
        pendingTasksCount: pendingCount
      });
    }
  }
};
