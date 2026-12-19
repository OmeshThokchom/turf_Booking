import { useEffect, useRef } from 'react';

interface AnimeActionBackdropProps {
  compact?: boolean;
}

export function AnimeActionBackdrop({ compact = false }: AnimeActionBackdropProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      video.pause();
      return;
    }

    video.defaultMuted = true;
    video.muted = true;

    const tryPlay = () => {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay restricted — poster stays visible gracefully
        });
      }
    };

    tryPlay();
    video.addEventListener('canplay', tryPlay);
    return () => video.removeEventListener('canplay', tryPlay);
  }, []);

  const focalClass = compact ? 'object-[56%_22%]' : 'object-[65%_center]';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#071019]">
      {/* Instant-paint poster fallback behind the video */}
      <img
        src="/videos/ilsa-anime-poster.jpg?v=2"
        alt="High-action Japanese anime football match under ILSA floodlights"
        className={`absolute inset-0 h-full w-full object-cover ${focalClass}`}
      />

      {/* Full-bleed looping high-action Japanese anime video (audio stripped) */}
      <video
        ref={videoRef}
        src="/videos/ilsa-anime-action.mp4?v=2"
        poster="/videos/ilsa-anime-poster.jpg?v=2"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover ${focalClass}`}
      />

      {/* Editorial readability scrim tailored for desktop vs mobile */}
      {compact ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(7,15,22,0.44) 0%, rgba(7,15,22,0.10) 22%, rgba(7,15,22,0.16) 40%, rgba(7,15,22,0.74) 64%, rgba(7,15,22,0.92) 86%, rgba(7,15,22,0.96) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 bottom-4 h-56 w-56 rounded-full opacity-22 blur-3xl"
            style={{ background: '#2be08c' }}
          />
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(7,15,22,0.88) 0%, rgba(7,15,22,0.72) 34%, rgba(7,15,22,0.22) 60%, rgba(7,15,22,0.08) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(7,15,22,0.34) 0%, rgba(7,15,22,0) 24%, rgba(7,15,22,0) 76%, rgba(7,15,22,0.52) 100%)',
            }}
          />
          {/* Subtle emerald stadium atmosphere glow tying the left editorial column into the turf */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full opacity-25 blur-3xl"
            style={{ background: '#2be08c' }}
          />
        </>
      )}
    </div>
  );
}
