export type ChatLink = { url: string; host: string; kind: "image" | "video" | "youtube" | "vimeo" | "website"; embedUrl?: string };

export function describeChatLink(raw: string): ChatLink | null {
  try {
    const url = new URL(raw.startsWith("www.") ? `https://${raw}` : raw);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    // Never load local/network addresses from a message.
    if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.localhost') || host.includes(':') || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return null;
    const link: ChatLink = { url: url.href, host: host.replace(/^www\./, ''), kind: 'website' };
    if (/\.(jpe?g|png|gif|webp|avif)$/i.test(url.pathname)) link.kind = 'image';
    else if (/\.(mp4|webm|mov|m4v)$/i.test(url.pathname)) link.kind = 'video';
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) {
      const id = host === 'youtu.be' ? url.pathname.split('/')[1] : url.searchParams.get('v') ?? (/^\/(shorts|embed)\//.test(url.pathname) ? url.pathname.split('/')[2] : null);
      if (id && /^[\w-]{11}$/.test(id)) {
        link.kind = 'youtube';
        link.embedUrl = `https://www.youtube-nocookie.com/embed/${id}`;
      }
    } else if (['vimeo.com', 'www.vimeo.com'].includes(host)) {
      const id = url.pathname.split('/')[1];
      if (id && /^\d+$/.test(id)) {
        link.kind = 'vimeo';
        link.embedUrl = `https://player.vimeo.com/video/${id}`;
      }
    }
    return link;
  } catch { return null; }
}

export function splitChatLinks(text: string): { text: string; link: ChatLink | null }[] {
  const parts: { text: string; link: ChatLink | null }[] = [];
  const pattern = /(?:https?:\/\/|www\.)[^\s<>"']+/gi;
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    if (start > end) parts.push({ text: text.slice(end, start), link: null });
    const raw = match[0].replace(/[.,!?;:]+$/, '').replace(/\)+$/, (tail) => {
      const opens = (match[0].match(/\(/g) ?? []).length;
      const closes = (match[0].match(/\)/g) ?? []).length;
      return tail.slice(0, Math.max(0, tail.length - Math.max(0, closes - opens)));
    });
    parts.push({ text: raw, link: describeChatLink(raw) });
    end = start + raw.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), link: null });
  return parts;
}

export function chatPreviewLinks(text: string): ChatLink[] {
  const unique = new Map<string, ChatLink>();
  for (const part of splitChatLinks(text)) if (part.link) unique.set(part.link.url, part.link);
  return [...unique.values()].slice(0, 3);
}