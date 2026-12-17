import { useState } from 'react';
import { ExternalLink, Image, Play, Link as LinkIcon } from 'lucide-react';
import { chatPreviewLinks, splitChatLinks, type ChatLink } from '@/lib/chat-links';

function Preview({ link }: { link: ChatLink }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const media = link.kind !== 'website';
  const title = link.kind === 'image' ? 'Fotka' : media ? 'Video' : 'Odkaz';
  return (
    <div className="mt-2 min-w-0 overflow-hidden rounded-xl border border-current/20 bg-background/10">
      {media && !failed && (
        loaded ? (
          <div className="aspect-video w-full overflow-hidden bg-background/20">
            {link.kind === 'image' ? (
              <a href={link.url} target="_blank" rel="noopener noreferrer" aria-label="Otevřít fotku">
                <img src={link.url} alt="Fotka z odkazu" referrerPolicy="no-referrer" loading="lazy" className="h-full w-full object-contain" onError={() => setFailed(true)} />
              </a>
            ) : link.kind === 'video' ? (
              <video src={link.url} controls playsInline preload="none" aria-label="Video z odkazu" className="h-full w-full" onError={() => setFailed(true)} />
            ) : (
              <iframe src={link.embedUrl} title={`Video z ${link.host}`} referrerPolicy="no-referrer" allow="fullscreen; picture-in-picture" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" className="h-full w-full border-0" />
            )}
          </div>
        ) : (
          <button type="button" onClick={() => setLoaded(true)} aria-label={`${link.kind === 'image' ? 'Načíst fotku' : 'Načíst video'} z ${link.host}`} className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-background/10 p-3 text-center active:opacity-80">
            {link.kind === 'image' ? <Image className="h-7 w-7" /> : <Play className="h-7 w-7" />}
            <span className="text-xs font-medium">{link.kind === 'image' ? 'Načíst fotku' : 'Načíst video'}</span>
            <span className="text-[10px] opacity-75">Externí obsah se načte až po klepnutí.</span>
          </button>
        )
      )}
      {failed && <p role="status" className="p-3 text-xs">Náhled není dostupný. Otevři původní odkaz.</p>}
      <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 px-3 py-2 text-xs" aria-label={`Otevřít odkaz: ${link.host}`}>
        <LinkIcon className="h-3.5 w-3.5 shrink-0" />
        <span className="min-w-0 flex-1"><span className="block font-medium">{title}</span><span className="block truncate opacity-75">{link.host}</span></span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>
    </div>
  );
}

export function ChatMessageText({ text }: { text: string }) {
  return (
    <>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
        {splitChatLinks(text).map((part, index) => part.link ? <a key={index} href={part.link.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{part.text}</a> : part.text)}
      </p>
      {chatPreviewLinks(text).map((link) => <Preview key={link.url} link={link} />)}
    </>
  );
}