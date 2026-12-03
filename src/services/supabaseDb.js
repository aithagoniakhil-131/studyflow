// Supabase Driver for StudyFlow (Production Engine)
import { createClient } from '@supabase/supabase-js';
import { localStorageDb } from './localStorageDb';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Safe initialization of client
export const supabase = (supabaseUrl && supabaseAnonKey && supabaseUrl !== 'YOUR_SUPABASE_URL')
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const isSupabase = !!supabase;

// Sanitize empty strings for PostgreSQL date/time/uuid columns
const sanitizeTaskPayload = (payload = {}) => {
  const clean = { ...payload };
  if (clean.due_time === '') clean.due_time = null;
  if (clean.repeat_until === '') clean.repeat_until = null;
  if (clean.exam_id === '') clean.exam_id = null;
  if (clean.repeat_type === '') clean.repeat_type = null;
  return clean;
};

const sanitizeExamPayload = (payload = {}) => {
  const clean = { ...payload };
  if (clean.time === '') clean.time = null;
  return clean;
};

// Supabase DB operations reflecting schema and RLS policies
export const supabaseDb = {
  profiles: {
    get: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      return data;
    },
    create: async (id, data) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data: inserted, error } = await supabase
        .from('profiles')
        .insert({
          id,
          ...data,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return inserted;
    },
    update: async (id, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  },

  settings: {
    get: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      return data;
    },
    update: async (userId, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('user_settings')
        .upsert({ user_id: userId, ...updates, updated_at: new Date().toISOString() })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  },

  tasks: {
    list: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data;
    },
    get: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    create: async (userId, taskData) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const cleanData = sanitizeTaskPayload(taskData);
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          user_id: userId,
          ...cleanData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const cleanUpdates = sanitizeTaskPayload(updates);
      const { data, error } = await supabase
        .from('tasks')
        .update({
          ...cleanUpdates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  resources: {
    list: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data;
    },
    get: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    create: async (userId, resData) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('resources')
        .insert({
          user_id: userId,
          ...resData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('resources')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('resources')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  taskResources: {
    listForTask: async (taskId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('task_resources')
        .select('resources(*)')
        .eq('task_id', taskId);
      if (error) throw error;
      return data.map(item => item.resources).filter(Boolean);
    },
    listForResource: async (resId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('task_resources')
        .select('tasks(*)')
        .eq('resource_id', resId);
      if (error) throw error;
      return data.map(item => item.tasks).filter(Boolean);
    },
    link: async (taskId, resId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('task_resources')
        .insert({ task_id: taskId, resource_id: resId })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    unlink: async (taskId, resId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('task_resources')
        .delete()
        .eq('task_id', taskId)
        .eq('resource_id', resId);
      if (error) throw error;
      return true;
    }
  },

  weeklyGoals: {
    list: async (userId, weekStart) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('weekly_goals')
        .select('*')
        .eq('user_id', userId)
        .eq('week_start', weekStart);
      if (error) throw error;
      return data;
    },
    create: async (userId, title, weekStart) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('weekly_goals')
        .insert({
          user_id: userId,
          title,
          week_start: weekStart,
          completed: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    update: async (id, completed) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('weekly_goals')
        .update({ completed, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('weekly_goals')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  habits: {
    list: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data;
    },
    create: async (userId, habitData) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('habits')
        .insert({
          user_id: userId,
          ...habitData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('habits')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  habitLogs: {
    listForWeek: async (userId, startDate, endDate) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('habit_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate);
      if (error) throw error;
      return data;
    },
    toggleLog: async (userId, habitId, date, completed) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      if (!completed) {
        // Delete log if unchecked
        const { error } = await supabase
          .from('habit_logs')
          .delete()
          .eq('user_id', userId)
          .eq('habit_id', habitId)
          .eq('date', date);
        if (error) throw error;
        return null;
      } else {
        const { data, error } = await supabase
          .from('habit_logs')
          .upsert(
            {
              user_id: userId,
              habit_id: habitId,
              date,
              completed: true,
              updated_at: new Date().toISOString()
            },
            { onConflict: 'user_id,habit_id,date' }
          )
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    }
  },

  subtasks: {
    list: async (taskId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('subtasks')
        .select('*')
        .eq('task_id', taskId)
        .order('position', { ascending: true });
      if (error) throw error;
      return data;
    },
    create: async (taskId, userId, title) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('subtasks')
        .insert({
          task_id: taskId,
          user_id: userId,
          title,
          completed: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('subtasks')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('subtasks')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  exams: {
    list: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('exams')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data;
    },
    create: async (userId, examData) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const cleanData = sanitizeExamPayload(examData);
      const { data, error } = await supabase
        .from('exams')
        .insert({
          user_id: userId,
          ...cleanData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const cleanUpdates = sanitizeExamPayload(updates);
      const { data, error } = await supabase
        .from('exams')
        .update({ ...cleanUpdates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('exams')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  studySessions: {
    list: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data;
    },
    create: async (userId, sessionData) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('study_sessions')
        .insert({
          user_id: userId,
          ...sessionData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  },

  semesterGoals: {
    list: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('semester_goals')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data;
    },
    create: async (userId, goalData) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('semester_goals')
        .insert({
          user_id: userId,
          ...goalData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('semester_goals')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('semester_goals')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  achievements: {
    listMaster: async () => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('achievements')
        .select('*');
      if (error) throw error;
      return data;
    },
    listUnlocked: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('user_achievements')
        .select('*, achievements(*)')
        .eq('user_id', userId);
      if (error) throw error;
      return data.map(item => ({
        ...item.achievements,
        unlocked_at: item.unlocked_at
      })).filter(Boolean);
    },
    unlock: async (userId, achievementId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('user_achievements')
        .insert({
          user_id: userId,
          achievement_id: achievementId,
          unlocked_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  },

  notifications: {
    list: async (userId) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      return data;
    },
    create: async (userId, title, message, type) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          title,
          message,
          type: type || 'info',
          read: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    markRead: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { data, error } = await supabase
        .from('notifications')
        .update({ read: true, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    delete: async (id) => {
      if (!supabase) throw new Error('Supabase client not initialized');
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    }
  },

  notes: {
    list: async (userId) => {
      if (!supabase) return localStorageDb.notes.list(userId);
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', userId)
        .order('pinned', { ascending: false })
        .order('updated_at', { ascending: false });
      if (error) return localStorageDb.notes.list(userId);
      return data;
    },
    create: async (userId, noteData) => {
      if (!supabase) return localStorageDb.notes.create(userId, noteData);
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('notes')
        .insert({
          user_id: userId,
          title: noteData.title || 'Untitled Note',
          subject: noteData.subject || 'General',
          tags: noteData.tags || [],
          pinned: !!noteData.pinned,
          content: noteData.content || '',
          created_at: now,
          updated_at: now
        })
        .select()
        .single();
      if (error) return localStorageDb.notes.create(userId, noteData);
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) return localStorageDb.notes.update(id, updates);
      const { data, error } = await supabase
        .from('notes')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) return localStorageDb.notes.update(id, updates);
      return data;
    },
    delete: async (id) => {
      if (!supabase) return localStorageDb.notes.delete(id);
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', id);
      if (error) return localStorageDb.notes.delete(id);
      return true;
    }
  },

  stickyNotes: {
    list: async (userId) => {
      if (!supabase) return localStorageDb.stickyNotes.list(userId);
      const { data, error } = await supabase
        .from('sticky_notes')
        .select('*')
        .eq('user_id', userId)
        .order('pinned', { ascending: false })
        .order('updated_at', { ascending: false });
      if (error) return localStorageDb.stickyNotes.list(userId);
      return data;
    },
    create: async (userId, stickyData) => {
      if (!supabase) return localStorageDb.stickyNotes.create(userId, stickyData);
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('sticky_notes')
        .insert({
          user_id: userId,
          title: stickyData.title || 'Quick Note',
          content: stickyData.content || '',
          color: stickyData.color || 'amber',
          subject: stickyData.subject || 'General',
          pinned: !!stickyData.pinned,
          created_at: now,
          updated_at: now
        })
        .select()
        .single();
      if (error) return localStorageDb.stickyNotes.create(userId, stickyData);
      return data;
    },
    update: async (id, updates) => {
      if (!supabase) return localStorageDb.stickyNotes.update(id, updates);
      const { data, error } = await supabase
        .from('sticky_notes')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) return localStorageDb.stickyNotes.update(id, updates);
      return data;
    },
    delete: async (id) => {
      if (!supabase) return localStorageDb.stickyNotes.delete(id);
      const { error } = await supabase
        .from('sticky_notes')
        .delete()
        .eq('id', id);
      if (error) return localStorageDb.stickyNotes.delete(id);
      return true;
    }
  }
};
