-- Fix critical bug where habit_logs.user_id referenced public.habits(id) instead of public.profiles(id)
ALTER TABLE public.habit_logs
  DROP CONSTRAINT IF EXISTS habit_logs_user_id_fkey;

ALTER TABLE public.habit_logs
  ADD CONSTRAINT habit_logs_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
