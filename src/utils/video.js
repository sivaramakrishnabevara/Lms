export const FALLBACK_VIDEO_THUMB =
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60';

export function resolveVideoThumbnail(videoUrl, thumbnailUrl) {
  if (thumbnailUrl && typeof thumbnailUrl === 'string' && thumbnailUrl.trim() !== '') {
    return thumbnailUrl.trim();
  }
  if (!videoUrl || typeof videoUrl !== 'string') {
    return FALLBACK_VIDEO_THUMB;
  }

  const url = videoUrl.trim();
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?/ ]{11})/i
  );
  if (ytMatch && ytMatch[1]) {
    return `https://img.youtube.com/vi/${ytMatch[1]}/mqdefault.jpg`;
  }

  const vimeoMatch = url.match(
    /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/[^/]*\/videos\/|album\/\d+\/video\/|video\/|)(\d+)/i
  );
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://vumbnail.com/${vimeoMatch[1]}.jpg`;
  }

  return FALLBACK_VIDEO_THUMB;
}

export function handleVideoThumbFallback(e) {
  const img = e?.currentTarget;
  if (!img) return;
  if (img.dataset.fallbackTried === '1') {
    img.src = FALLBACK_VIDEO_THUMB;
    return;
  }
  img.dataset.fallbackTried = '1';
  if (img.src && img.src.includes('/mqdefault.jpg')) {
    img.src = img.src.replace('/mqdefault.jpg', '/hqdefault.jpg');
    return;
  }
  img.src = FALLBACK_VIDEO_THUMB;
}

export function parseYouTubeTimeToSeconds(value) {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  if (/^\d+$/.test(raw)) {
    return parseInt(raw, 10);
  }
  if (/^\d+(:\d{1,2}){1,2}$/.test(raw)) {
    return raw.split(':').reduce((acc, part) => acc * 60 + parseInt(part, 10), 0);
  }

  const hmsMatch = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
  if (hmsMatch && (hmsMatch[1] || hmsMatch[2] || hmsMatch[3])) {
    const hours = hmsMatch[1] ? parseInt(hmsMatch[1], 10) : 0;
    const mins = hmsMatch[2] ? parseInt(hmsMatch[2], 10) : 0;
    const secs = hmsMatch[3] ? parseInt(hmsMatch[3], 10) : 0;
    return hours * 3600 + mins * 60 + secs;
  }
  return null;
}

export function buildYouTubeEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const ytMatch = rawUrl.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?/ ]{11})/i
  );
  if (!ytMatch || !ytMatch[1]) return null;

  const videoId = ytMatch[1];
  const embedParams = new URLSearchParams({ autoplay: '1' });

  let startSeconds = null;
  let endSeconds = null;

  try {
    const parsed = new URL(rawUrl, window.location.href);
    const startParam = parsed.searchParams.get('start') || parsed.searchParams.get('t');
    const endParam = parsed.searchParams.get('end');

    startSeconds = parseYouTubeTimeToSeconds(startParam);
    if (startSeconds === null && parsed.hash) {
      const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
      startSeconds = parseYouTubeTimeToSeconds(hashParams.get('t') || hashParams.get('start'));
    }
    endSeconds = parseYouTubeTimeToSeconds(endParam);
  } catch {
    const startMatch = rawUrl.match(/[?&#](?:start|t)=([^&#]+)/i);
    const endMatch = rawUrl.match(/[?&#]end=([^&#]+)/i);
    startSeconds = startMatch ? parseYouTubeTimeToSeconds(startMatch[1]) : null;
    endSeconds = endMatch ? parseYouTubeTimeToSeconds(endMatch[1]) : null;
  }

  if (startSeconds !== null && startSeconds >= 0) {
    embedParams.set('start', String(startSeconds));
  }
  if (endSeconds !== null && endSeconds > 0) {
    embedParams.set('end', String(endSeconds));
  }

  return `https://www.youtube.com/embed/${videoId}?${embedParams.toString()}`;
}
