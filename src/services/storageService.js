import { supabase } from '../lib/supabase';
import { validateImageFile } from '../utils/validation';
import { translate, getLang } from '../i18n';

const BUCKET = 'issue-images';
const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Uploads to "<userId>/<uuid>.<ext>" - storage policies only allow users to
// write inside their own folder. Returns the public URL.
export async function uploadIssueImage(file, userId) {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const path = `${userId}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(translate(getLang(), 'errors.uploadFailed', { message: error.message }));

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export function getPathFromUrl(url) {
  if (!url) return null;
  const marker = `/object/public/${BUCKET}/`;
  const index = url.indexOf(marker);
  return index === -1 ? null : decodeURIComponent(url.slice(index + marker.length));
}

// Best effort: a leftover image should never block the main action.
export async function deleteIssueImage(url) {
  const path = getPathFromUrl(url);
  if (!path) return;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.warn('Could not delete image:', error.message);
}

// Removes every photo of a deleted report: the original, the current "after"
// photo and older after photos kept in the status history.
export async function deleteAllImages(issue, updates = []) {
  const urls = new Set([issue.image_url, issue.resolved_image_url, ...updates.map((u) => u.image_url)]);
  await Promise.all([...urls].filter(Boolean).map(deleteIssueImage));
}
