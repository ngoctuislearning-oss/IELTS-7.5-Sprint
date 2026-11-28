import { useCallback, useEffect, useRef, useState } from 'react';
import { stopExaminerSpeech } from '../utils/examinerSpeech';

export interface RecordedAudioItem {
  blob: Blob;
  url: string;
  durationSeconds: number;
}

export function formatSpeakingSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface UseSpeakingRecorderOptions {
  onRecordingComplete?: (targetId: string, durationSeconds: number) => void;
}

export function useSpeakingRecorder(options?: UseSpeakingRecorderOptions) {
  const [activeRecordingId, setActiveRecordingId] = useState<string | null>(null);
  const [activeTimeLimit, setActiveTimeLimit] = useState<number>(60);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [recordErrorById, setRecordErrorById] = useState<Record<string, string>>({});
  const [limitNoticeById, setLimitNoticeById] = useState<Record<string, string>>({});
  const [audioById, setAudioById] = useState<Record<string, RecordedAudioItem>>({});

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);
  const audioByIdRef = useRef(audioById);
  audioByIdRef.current = audioById;
  const onRecordingCompleteRef = useRef(options?.onRecordingComplete);
  onRecordingCompleteRef.current = options?.onRecordingComplete;

  const cleanupHardware = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      stopExaminerSpeech();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupHardware();
      Object.values(audioByIdRef.current).forEach((item) => {
        if (item?.url) URL.revokeObjectURL(item.url);
      });
    };
  }, [cleanupHardware]);

  useEffect(() => {
    if (!activeRecordingId) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSeconds(elapsedRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, [activeRecordingId]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setActiveRecordingId(null);
  }, []);

  useEffect(() => {
    if (activeRecordingId && elapsedSeconds >= activeTimeLimit) {
      const finishedId = activeRecordingId;
      stopRecording();
      setLimitNoticeById((prev) => ({
        ...prev,
        [finishedId]: `Time limit reached (${formatSpeakingSeconds(activeTimeLimit)}). Recording stopped automatically—listen back or analyze your answer.`,
      }));
    }
  }, [activeRecordingId, elapsedSeconds, activeTimeLimit, stopRecording]);

  const startRecording = useCallback(
    async (targetId: string, timeLimitSeconds: number) => {
      stopExaminerSpeech();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }

      setRecordErrorById((prev) => {
        const copy = { ...prev };
        delete copy[targetId];
        return copy;
      });
      setLimitNoticeById((prev) => {
        const copy = { ...prev };
        delete copy[targetId];
        return copy;
      });

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setRecordErrorById((prev) => ({
          ...prev,
          [targetId]: 'Microphone recording is not supported in this browser.',
        }));
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              channelCount: 1,
              sampleRate: 16000,
              echoCancellation: true,
              noiseSuppression: true,
            },
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
        streamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          analyser.getByteFrequencyData(dataArray);
          const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
          setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
          rafRef.current = requestAnimationFrame(updateMeter);
        };
        updateMeter();

        const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : '';

        let recorder: MediaRecorder;
        try {
          recorder = preferredMime
            ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 24000 })
            : new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
        } catch {
          recorder = preferredMime
            ? new MediaRecorder(stream, { mimeType: preferredMime })
            : new MediaRecorder(stream);
        }

        mediaRecorderRef.current = recorder;
        chunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            chunksRef.current.push(e.data);
          }
        };

        recorder.onstop = () => {
          const duration = elapsedRef.current;
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: mimeType });
          const url = URL.createObjectURL(blob);
          setAudioById((prev) => {
            const old = prev[targetId];
            if (old?.url) URL.revokeObjectURL(old.url);
            return { ...prev, [targetId]: { blob, url, durationSeconds: duration } };
          });
          cleanupHardware();
          onRecordingCompleteRef.current?.(targetId, duration);
        };

        elapsedRef.current = 0;
        setElapsedSeconds(0);
        setActiveTimeLimit(timeLimitSeconds);
        recorder.start(250);
        setActiveRecordingId(targetId);
      } catch (err) {
        cleanupHardware();
        setRecordErrorById((prev) => ({
          ...prev,
          [targetId]:
            err instanceof Error ? `Microphone access failed: ${err.message}` : 'Microphone permission was denied.',
        }));
      }
    },
    [cleanupHardware]
  );

  const clearAudioByPrefix = useCallback((prefix: string) => {
    setAudioById((prev) => {
      const next: Record<string, RecordedAudioItem> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k.startsWith(prefix)) {
          if (v?.url) URL.revokeObjectURL(v.url);
        } else {
          next[k] = v;
        }
      }
      return next;
    });
    setLimitNoticeById((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith(prefix)) next[k] = v;
      }
      return next;
    });
    setRecordErrorById((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith(prefix)) next[k] = v;
      }
      return next;
    });
  }, []);

  return {
    activeRecordingId,
    activeTimeLimit,
    elapsedSeconds,
    micLevel,
    audioById,
    recordErrorById,
    limitNoticeById,
    startRecording,
    stopRecording,
    clearAudioByPrefix,
  };
}
