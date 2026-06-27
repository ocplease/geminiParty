import { useEffect, useRef } from 'react';

type CountdownSecond = 1 | 2 | 3;

function isCountdownSecond(value: number): value is CountdownSecond {
  return value === 1 || value === 2 || value === 3;
}

export function useCountdownAudio(active: boolean, secondsRemaining: number): void {
  const playersRef = useRef<Record<CountdownSecond, HTMLAudioElement | null>>({
    1: null,
    2: null,
    3: null,
  });
  const lastPlayedRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    playersRef.current = {
      1: new Audio('/sound/1.mp3'),
      2: new Audio('/sound/2.mp3'),
      3: new Audio('/sound/3.mp3'),
    };
    return () => {
      Object.values(playersRef.current).forEach((player) => {
        player?.pause();
        player!.src = '';
      });
    };
  }, []);

  useEffect(() => {
    if (!active || !isCountdownSecond(secondsRemaining)) {
      lastPlayedRef.current = null;
      return;
    }
    if (lastPlayedRef.current === secondsRemaining) {
      return;
    }
    lastPlayedRef.current = secondsRemaining;
    const player = playersRef.current[secondsRemaining];
    if (player) {
      player.currentTime = 0;
      void player.play().catch(() => undefined);
    }
  }, [active, secondsRemaining]);
}
