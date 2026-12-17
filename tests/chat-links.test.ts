import { describe, expect, test } from 'bun:test';
import { describeChatLink, splitChatLinks, chatPreviewLinks } from '../src/lib/chat-links';

describe('chat link previews', () => {
  test('recognizes photo and video URLs with queries', () => {
    expect(describeChatLink('https://example.com/photo.JPG?token=x')?.kind).toBe('image');
    expect(describeChatLink('https://example.com/movie.mp4?x=1')?.kind).toBe('video');
  });
  test('recognizes YouTube watch, short links and Shorts', () => {
    for (const url of ['https://youtube.com/watch?v=abcdefghijk', 'https://youtu.be/abcdefghijk', 'https://youtube.com/shorts/abcdefghijk']) {
      expect(describeChatLink(url)?.embedUrl).toBe('https://www.youtube-nocookie.com/embed/abcdefghijk');
    }
    expect(describeChatLink('https://youtube.com/watch?v=invalid')?.kind).toBe('website');
    expect(describeChatLink('https://vimeo.com/123456')?.kind).toBe('vimeo');
  });
  test('preserves text and punctuation while linking URLs', () => {
    const text = 'Mrkni (https://example.com/photo.png), a www.example.com!';
    const parts = splitChatLinks(text);
    expect(parts.map(p => p.text).join('')).toBe(text);
    expect(parts.filter(p => p.link).map(p => p.link?.url)).toEqual(['https://example.com/photo.png', 'https://www.example.com/']);
  });
  test('rejects unsafe schemes, credentials and network addresses', () => {
    for (const url of ['javascript:alert(1)', 'file:///a', 'https://user:pass@example.com', 'http://127.0.0.1/a.png', 'http://localhost/a', 'http://test.local/a', 'http://[::1]/a']) expect(describeChatLink(url)).toBeNull();
    expect(describeChatLink('https://youtube.com.evil.example/watch?v=abcdefghijk')?.kind).toBe('website');
  });
  test('deduplicates previews and limits them to three without removing text', () => {
    const text = 'https://a.example/ https://a.example/ https://b.example/ https://c.example/ https://d.example/';
    expect(chatPreviewLinks(text)).toHaveLength(3);
    expect(splitChatLinks(text).map(p => p.text).join('')).toBe(text);
  });
});