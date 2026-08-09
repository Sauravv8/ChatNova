import React, { useRef, useState } from 'react';

interface VoiceNotePlayerProps {
  src: string;
  duration?: number | null;
}

export default function VoiceNotePlayer({ src, duration }: VoiceNotePlayerProps): React.ReactElement {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const toggle = (): void => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) { audio.pause(); } else { void audio.play(); }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = (): void => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setProgress((audio.currentTime / audio.duration) * 100);
    setCurrentTime(Math.floor(audio.currentTime));
  };

  const handleEnded = (): void => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>): void => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    audio.currentTime = pct * audio.duration;
  };

  const formatTime = (s: number): string => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // Generate fake waveform bars
  const bars = 28;
  const barHeights = useRef(
    Array.from({ length: bars }, () => 8 + Math.random() * 22),
  ).current;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: '8px 12px', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)', minWidth: 220, maxWidth: 300 }}>
      <audio ref={audioRef} src={src} onTimeUpdate={handleTimeUpdate} onEnded={handleEnded} preload="metadata" />

      {/* Play/Pause */}
      <button
        onClick={toggle}
        style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, color: '#fff', fontSize: 14 }}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>

      {/* Waveform */}
      <div
        onClick={handleSeek}
        style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 1, height: 30, cursor: 'pointer', position: 'relative' }}
      >
        {barHeights.map((h, i) => {
          const barPct = ((i + 1) / bars) * 100;
          const isActive = barPct <= progress;
          return (
            <div
              key={i}
              style={{
                width: 3, borderRadius: 2,
                height: h,
                background: isActive ? 'var(--accent)' : 'var(--border)',
                transition: 'background 100ms',
              }}
            />
          );
        })}
      </div>

      {/* Duration */}
      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', minWidth: 32, textAlign: 'right' }}>
        {formatTime(isPlaying ? currentTime : (duration ?? 0))}
      </span>
    </div>
  );
}
