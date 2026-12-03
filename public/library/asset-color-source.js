// Only the Wiki's public image directories are valid editor inputs.
export function assetImagePath(value) {
  if (typeof value !== 'string' || !/^\/(?:assets|media)\//.test(value)) return null;
  try {
    const segments = value.slice(1).split('/').map(decodeURIComponent);
    if (segments.some(part => !part || part === '.' || part === '..' || /[%/\\?#\u0000-\u001f]/.test(part))) return null;
    if (!/\.(?:png|jpe?g|webp|gif|avif)$/i.test(segments.at(-1))) return null;
    return '/' + segments.map(encodeURIComponent).join('/');
  } catch {
    return null;
  }
}
