import { useState, useRef, useCallback } from 'react';

interface VoiceRecorderState {
  isRecording: boolean;
  duration: number;
  audioBlob: Blob | null;
  error: string | null;
}

export function useVoiceRecorder() {
  const [state, setState] = useState<VoiceRecorderState>({
    isRecording: false, duration: 0, audioBlob: null, error: null,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setState((prev) => ({ ...prev, isRecording: false, audioBlob: blob }));
        // Stop all tracks
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
      };

      recorder.start(100); // collect data every 100ms
      startTimeRef.current = Date.now();

      timerRef.current = setInterval(() => {
        setState((prev) => ({ ...prev, duration: Math.floor((Date.now() - startTimeRef.current) / 1000) }));
      }, 500);

      setState({ isRecording: true, duration: 0, audioBlob: null, error: null });
    } catch {
      setState((prev) => ({ ...prev, error: 'Microphone access denied' }));
    }
  }, []);

  const stop = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const cancel = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setState({ isRecording: false, duration: 0, audioBlob: null, error: null });
  }, []);

  const reset = useCallback(() => {
    setState({ isRecording: false, duration: 0, audioBlob: null, error: null });
  }, []);

  return { ...state, start, stop, cancel, reset };
}
