// Mobile Release Download Service (Supabase Storage + PWA Install Bridge)
import { supabase } from './supabaseDb';

const DEFAULT_BUCKET = import.meta.env.VITE_MOBILE_APP_BUCKET || 'mobile-releases';
const DEFAULT_FILE = import.meta.env.VITE_MOBILE_APP_PATH || 'studyflow-mobile.apk';

export const mobileReleaseService = {
  bucket: DEFAULT_BUCKET,
  defaultFileName: DEFAULT_FILE,

  // Inspect Supabase Storage bucket for an available mobile release file
  checkSupabaseRelease: async () => {
    if (!supabase) {
      return {
        configured: false,
        available: false,
        bucket: DEFAULT_BUCKET,
        fileName: DEFAULT_FILE,
        publicUrl: null,
        sizeBytes: null,
        updatedAt: null,
        reason: 'Supabase client is running in offline LocalStorage mode.'
      };
    }

    try {
      const { data: files, error } = await supabase.storage.from(DEFAULT_BUCKET).list('', {
        limit: 20,
        sortBy: { column: 'updated_at', order: 'desc' }
      });

      if (error) {
        const { data: pubData } = supabase.storage.from(DEFAULT_BUCKET).getPublicUrl(DEFAULT_FILE);
        return {
          configured: true,
          available: false,
          bucket: DEFAULT_BUCKET,
          fileName: DEFAULT_FILE,
          publicUrl: pubData?.publicUrl || null,
          sizeBytes: null,
          updatedAt: null,
          reason: error.message
        };
      }

      // Prefer exact default file, else any .apk / .ipa / .zip release artifact
      const matched =
        (files || []).find(f => f.name === DEFAULT_FILE) ||
        (files || []).find(f => /\.(apk|aab|ipa|zip)$/i.test(f.name));

      if (!matched) {
        const { data: pubData } = supabase.storage.from(DEFAULT_BUCKET).getPublicUrl(DEFAULT_FILE);
        return {
          configured: true,
          available: false,
          bucket: DEFAULT_BUCKET,
          fileName: DEFAULT_FILE,
          publicUrl: pubData?.publicUrl || null,
          sizeBytes: null,
          updatedAt: null,
          reason: `No APK uploaded yet in bucket "${DEFAULT_BUCKET}".`
        };
      }

      const { data: pubData } = supabase.storage.from(DEFAULT_BUCKET).getPublicUrl(matched.name);
      return {
        configured: true,
        available: true,
        bucket: DEFAULT_BUCKET,
        fileName: matched.name,
        publicUrl: pubData?.publicUrl || null,
        sizeBytes: matched.metadata?.size || null,
        updatedAt: matched.updated_at || matched.created_at || null,
        reason: null
      };
    } catch (err) {
      return {
        configured: true,
        available: false,
        bucket: DEFAULT_BUCKET,
        fileName: DEFAULT_FILE,
        publicUrl: null,
        sizeBytes: null,
        updatedAt: null,
        reason: err.message
      };
    }
  },

  // Trigger direct download from Supabase Storage
  downloadFromSupabase: async (fileName = DEFAULT_FILE) => {
    if (!supabase) {
      throw new Error('Supabase credentials are not configured.');
    }

    // Try signed/public URL first for fast streaming browser download
    const { data: pubData } = supabase.storage.from(DEFAULT_BUCKET).getPublicUrl(fileName);
    if (pubData?.publicUrl) {
      // Verify file is downloadable (handles private bucket fallback via blob download)
      const headRes = await fetch(pubData.publicUrl, { method: 'HEAD' });
      if (headRes.ok) {
        const a = document.createElement('a');
        a.href = pubData.publicUrl;
        a.download = fileName;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return { method: 'public_url', url: pubData.publicUrl, fileName };
      }
    }

    // Fallback: authenticated blob download via Supabase SDK
    const { data: blob, error } = await supabase.storage.from(DEFAULT_BUCKET).download(fileName);
    if (error || !blob) {
      const msg = error?.message || '';
      if (/bucket/i.test(msg)) {
        throw new Error(`Storage bucket "${DEFAULT_BUCKET}" was just created—refresh or upload "${fileName}" in Supabase Storage.`);
      }
      throw new Error(`No APK "${fileName}" uploaded yet in Supabase Storage → "${DEFAULT_BUCKET}".`);
    }

    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    return { method: 'blob', url: blobUrl, fileName };
  }
};
