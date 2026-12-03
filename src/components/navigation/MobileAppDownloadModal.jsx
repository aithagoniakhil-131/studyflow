import React, { useState, useEffect } from 'react';
import { mobileReleaseService } from '../../services/mobileReleaseService';
import { notificationEngine } from '../../services/notificationEngine';
import { sfx } from '../../services/sfxEngine';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui/Button';
import {
  Smartphone, Download, X, CheckCircle2, Bell, Sparkles,
  Cloud, ShieldCheck, Share2, ExternalLink
} from 'lucide-react';

export default function MobileAppDownloadModal({ isOpen, onClose, deferredPrompt, onInstallPWA }) {
  const toast = useToast();
  const [releaseInfo, setReleaseInfo] = useState(null);
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [notifPerm, setNotifPerm] = useState(() => notificationEngine.getPermission());

  const inspectRelease = async () => {
    setChecking(true);
    const info = await mobileReleaseService.checkSupabaseRelease();
    setReleaseInfo(info);
    setChecking(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    setNotifPerm(notificationEngine.getPermission());
    inspectRelease();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSupabaseDownload = async () => {
    if (!releaseInfo?.available) {
      sfx.click();
      toast.info(`Upload "${mobileReleaseService.defaultFileName}" to Supabase Storage → "${mobileReleaseService.bucket}", or install the Instant Mobile App (PWA) below.`);
      return;
    }
    try {
      setDownloading(true);
      sfx.click();
      const targetName = releaseInfo?.fileName || mobileReleaseService.defaultFileName;
      await mobileReleaseService.downloadFromSupabase(targetName);
      sfx.questClaim();
      toast.success(`Downloading ${targetName} from Supabase!`);
    } catch (err) {
      console.error('Supabase download error:', err);
      toast.error(err.message || 'Mobile release not uploaded to Supabase bucket yet.');
    } finally {
      setDownloading(false);
    }
  };

  const handleEnableNotifications = async () => {
    sfx.click();
    const perm = await notificationEngine.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      sfx.reminder();
      await notificationEngine.sendNativeNotification({
        title: '🔥 StudyFlow Reminders Active!',
        body: 'You will now receive real study, exam, and streak protection alerts on this device.',
        url: '/dashboard'
      });
      toast.success('Real mobile notifications enabled!');
    } else if (perm === 'denied') {
      toast.error('Notifications blocked in browser settings.');
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '';
    const mb = bytes / (1024 * 1024);
    return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-xl glass-panel rounded-3xl overflow-hidden relative text-left border border-sky-400/30 shadow-[0_0_50px_rgba(56,189,248,0.18)]">
        {/* Top Aesthetic Banner */}
        <div className="relative h-36 sm:h-40 overflow-hidden border-b border-white/[0.08]">
          <img
            src="/assets/motivation/focus-pomodoro.png"
            alt="StudyFlow Mobile App"
            className="w-full h-full object-cover object-center opacity-55 scale-105 select-none pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C12] via-[#0B0C12]/70 to-transparent" />

          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-2 rounded-xl bg-black/50 hover:bg-black/80 border border-white/15 text-zinc-200 hover:text-white cursor-pointer"
            aria-label="Close download modal"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl neon-app-btn flex items-center justify-center text-sky-200">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> StudyFlow Mobile
                </span>
                <h2 className="text-xl font-extrabold font-display text-white">
                  Get StudyFlow on Your Phone
                </h2>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* 1. Primary Supabase Storage Download Card */}
          <div className="rounded-2xl border border-sky-400/30 bg-sky-500/[0.07] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-sky-300" />
                  <h3 className="text-sm font-bold text-white">
                    Direct APK Download via Supabase
                  </h3>
                </div>
                <p className="text-xs text-zinc-300">
                  {checking
                    ? 'Checking Supabase Storage release...'
                    : releaseInfo?.available
                      ? `Ready: ${releaseInfo.fileName} ${releaseInfo.sizeBytes ? `(${formatBytes(releaseInfo.sizeBytes)})` : ''}`
                      : `Bucket: "${releaseInfo?.bucket || mobileReleaseService.bucket}" • File: "${releaseInfo?.fileName || mobileReleaseService.defaultFileName}"`}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                    releaseInfo?.available
                      ? 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30'
                      : 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                  }`}
                >
                  {checking ? 'Checking...' : releaseInfo?.available ? 'Live Build' : 'Awaiting APK'}
                </span>
                <button
                  type="button"
                  onClick={inspectRelease}
                  disabled={checking}
                  className="text-xs text-sky-300 hover:underline cursor-pointer disabled:opacity-40"
                >
                  Refresh
                </button>
              </div>
            </div>

            {!checking && !releaseInfo?.available && (
              <div className="space-y-2">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {releaseInfo?.configured
                    ? `Upload your APK as "${mobileReleaseService.defaultFileName}" to Supabase Storage → "${mobileReleaseService.bucket}", or grab the latest automated build from GitHub Releases:`
                    : 'Running in offline LocalStorage mode. Connect Supabase credentials and upload the APK to enable cloud APK downloads.'}
                </p>
                <a
                  href="https://github.com/aithagoniakhil-131/studyflow/releases/download/mobile-latest/studyflow-mobile.apk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 hover:underline"
                >
                  Download latest studyflow-mobile.apk from GitHub Releases <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={handleSupabaseDownload}
                disabled={downloading || checking || !releaseInfo?.configured}
                className="flex-1 min-w-[200px] py-2.5 px-4 rounded-xl neon-app-btn text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-all"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Downloading from Supabase...' : 'Download Android App (Supabase)'}</span>
              </button>

              {releaseInfo?.available && releaseInfo?.publicUrl && (
                <a
                  href={releaseInfo.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-semibold text-zinc-200 flex items-center gap-1.5"
                >
                  Direct Link <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* 2. Instant Installable Mobile Web App (PWA) */}
          <div className="rounded-2xl border border-white/[0.1] bg-white/[0.03] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Instant Mobile App (PWA)
                </h3>
              </div>
              <span className="text-xs text-emerald-300 font-medium">Works on Android & iOS</span>
            </div>

            {deferredPrompt ? (
              <Button
                variant="rayse"
                onClick={onInstallPWA}
                className="w-full py-2.5 rounded-xl text-sm"
              >
                <Smartphone className="w-4 h-4" />
                Install StudyFlow Mobile App Now
              </Button>
            ) : (
              <div className="text-xs text-zinc-400 space-y-1.5 leading-relaxed">
                <p className="flex items-center gap-1.5 text-zinc-300">
                  <Share2 className="w-3.5 h-3.5 text-sky-300 flex-shrink-0" />
                  <span>
                    <strong>Android Chrome:</strong> Tap menu (⋮) → <strong>Install app</strong> / <strong>Add to Home screen</strong>
                  </span>
                </p>
                <p className="flex items-center gap-1.5 text-zinc-300">
                  <Share2 className="w-3.5 h-3.5 text-purple-300 flex-shrink-0" />
                  <span>
                    <strong>iPhone Safari:</strong> Tap Share → <strong>Add to Home Screen</strong>
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* 3. Real Mobile Push Reminders */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5">
              <Bell className={`w-4 h-4 ${notifPerm === 'granted' ? 'text-emerald-400' : 'text-amber-300'}`} />
              <span className="text-xs text-zinc-300">
                {notifPerm === 'granted'
                  ? 'Real mobile reminders & streak alerts are active.'
                  : 'Enable real reminders for upcoming tasks, exams & streaks.'}
              </span>
            </div>

            {notifPerm === 'granted' ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 flex-shrink-0">
                <CheckCircle2 className="w-4 h-4" /> Active
              </span>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleEnableNotifications}
                className="rounded-xl text-xs flex-shrink-0"
              >
                <Bell className="w-3.5 h-3.5" /> Enable Reminders
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
