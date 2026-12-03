// Real Mobile & Web Notification Reminder Engine
import { sfx } from './sfxEngine';

const SENT_REMINDERS_KEY = 'studyflow_sent_reminders_v1';

export const notificationEngine = {
  isSupported: () => typeof window !== 'undefined' && 'Notification' in window,

  getPermission: () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  },

  registerServiceWorker: async () => {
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

  sendNativeNotification: async ({ title, body, tag = 'studyflow-reminder', url = '/dashboard' }) => {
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
      console.warn('Native notification failed:', err);
      return false;
    }
  },

  // Evaluate upcoming deadlines, exams, and streak protection reminders (idempotent per key/day)
  checkAndDispatchReminders: async ({ tasks = [], exams = [], streak = 0, settings = {}, onInAppAlert }) => {
    const todayStr = new Date().toISOString().split('T')[0];
    let sentMap = {};
    try {
      sentMap = JSON.parse(localStorage.getItem(SENT_REMINDERS_KEY) || '{}');
    } catch {
      sentMap = {};
    }

    const markSent = (key) => {
      sentMap[key] = Date.now();
      // Keep map tidy
      const entries = Object.entries(sentMap).slice(-60);
      localStorage.setItem(SENT_REMINDERS_KEY, JSON.stringify(Object.fromEntries(entries)));
    };

    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    // 1. Task due within next 45 minutes
    if (settings?.notif_tasks !== false) {
      for (const task of tasks) {
        if (task.status === 'completed' || task.status === 'cancelled') continue;
        if (task.due_date !== todayStr || !task.due_time) continue;
        const [hh, mm] = task.due_time.split(':').map(Number);
        if (Number.isNaN(hh) || Number.isNaN(mm)) continue;
        const dueMins = hh * 60 + mm;
        const diff = dueMins - nowMins;
        const key = `task_${task.id}_${todayStr}`;

        if (diff >= 0 && diff <= 45 && !sentMap[key]) {
          markSent(key);
          const msg = `"${task.title}" (${task.subject}) is due in ${diff === 0 ? 'now' : `${diff} min`}.`;
          if (onInAppAlert) onInAppAlert('Task Reminder', msg, 'warning');
          await notificationEngine.sendNativeNotification({
            title: '⏰ StudyFlow Task Reminder',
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
          const msg = `${exam.title} (${exam.subject}) is ${whenLabel} at ${exam.time || '09:00'}.`;
          if (onInAppAlert) onInAppAlert('Exam Alert', msg, 'warning');
          await notificationEngine.sendNativeNotification({
            title: `📘 Exam ${whenLabel}: ${exam.title}`,
            body: msg,
            tag: key,
            url: '/exams'
          });
        }
      }
    }

    // 3. Evening Streak Protection Reminder (after 6 PM if streak > 0 and tasks pending)
    if (settings?.notif_streak !== false && now.getHours() >= 18 && streak > 0) {
      const hasCompletedToday = tasks.some(t => t.status === 'completed' && t.completed_at && t.completed_at.startsWith(todayStr));
      const key = `streak_protect_${todayStr}`;
      if (!hasCompletedToday && !sentMap[key]) {
        markSent(key);
        const msg = `Protect your ${streak}-day streak! Complete 1 quick task or focus block before midnight.`;
        if (onInAppAlert) onInAppAlert('Streak Protection', msg, 'info');
        await notificationEngine.sendNativeNotification({
          title: `🔥 Protect Your ${streak}-Day Streak!`,
          body: msg,
          tag: key,
          url: '/dashboard'
        });
      }
    }
  }
};
