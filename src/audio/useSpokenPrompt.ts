import { useEffect, useRef } from 'react';

const SPEECH_OPTIONS = {
  lang: 'en-US',
  pitch: 1,
  rate: 0.92,
};

export function useSpokenPrompt(active: boolean, prompt: string): void {
  const lastSpokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      !active
      || typeof window === 'undefined'
      || !('speechSynthesis' in window)
      || prompt.trim().length === 0
    ) {
      lastSpokenRef.current = null;
      return;
    }
    if (lastSpokenRef.current === prompt) {
      return;
    }
    lastSpokenRef.current = prompt;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(prompt);
    Object.assign(utterance, SPEECH_OPTIONS);
    window.speechSynthesis.speak(utterance);

    return () => {
      if (lastSpokenRef.current === prompt) {
        window.speechSynthesis.cancel();
      }
    };
  }, [active, prompt]);
}
