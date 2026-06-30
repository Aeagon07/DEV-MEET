'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export interface TranscriptEntry {
    id: string;
    speaker: string;
    text: string;
    timestamp: Date;
    isFinal: boolean;
}

interface UseTranscriptionProps {
    meetingId: string;
    username: string;
    enabled?: boolean;
}

export function useTranscription({ meetingId, username, enabled = true }: UseTranscriptionProps) {
    const [entries, setEntries] = useState<TranscriptEntry[]>([]);
    const [liveText, setLiveText] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isSupported, setIsSupported] = useState(false);

    const recognitionRef = useRef<any>(null);
    const startTimeRef = useRef<number>(Date.now());
    const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Check browser support
    useEffect(() => {
        const SpeechRecognition =
            (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        setIsSupported(!!SpeechRecognition);
    }, []);

    const saveEntryToBackend = useCallback(async (text: string) => {
        const now = Date.now();
        const startTime = (startTimeRef.current - now) / -1000;
        try {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/transcript/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text,
                    start_time: startTime,
                    end_time: startTime + 2,
                    confidence: 1.0,
                }),
            });
        } catch (_) {
            // fail silently — transcript is still shown in UI
        }
    }, [meetingId]);

    const startListening = useCallback(() => {
        if (!isSupported) return;

        const SpeechRecognition =
            (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            setIsListening(true);
            startTimeRef.current = Date.now();
        };

        recognition.onresult = (event: any) => {
            let interim = '';
            let finalText = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    finalText += result[0].transcript;
                } else {
                    interim += result[0].transcript;
                }
            }

            setLiveText(interim);

            if (finalText.trim()) {
                const entry: TranscriptEntry = {
                    id: `${Date.now()}-${Math.random()}`,
                    speaker: username,
                    text: finalText.trim(),
                    timestamp: new Date(),
                    isFinal: true,
                };
                setEntries((prev) => [...prev, entry]);
                setLiveText('');
                saveEntryToBackend(finalText.trim());
            }
        };

        recognition.onerror = (e: any) => {
            if (e.error === 'no-speech' || e.error === 'aborted') return;
            console.warn('Speech recognition error:', e.error);
        };

        recognition.onend = () => {
            // Auto-restart if still meant to be listening
            if (recognitionRef.current) {
                restartTimerRef.current = setTimeout(() => {
                    try { recognitionRef.current?.start(); } catch (_) { }
                }, 300);
            }
        };

        recognitionRef.current = recognition;
        try { recognition.start(); } catch (_) { }
    }, [isSupported, username, saveEntryToBackend]);

    const stopListening = useCallback(() => {
        if (restartTimerRef.current) {
            clearTimeout(restartTimerRef.current);
            restartTimerRef.current = null;
        }
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }
        setIsListening(false);
        setLiveText('');
    }, []);

    // Auto-start when enabled
    useEffect(() => {
        if (enabled && isSupported) {
            startListening();
        } else {
            stopListening();
        }
        return () => stopListening();
    }, [enabled, isSupported]); // eslint-disable-line react-hooks/exhaustive-deps

    const generateSummary = useCallback(async (): Promise<any> => {
        const inlineEntries = entries.map((e) => ({
            speaker: e.speaker,
            text: e.text,
            timestamp: e.timestamp.toISOString(),
        }));

        const res = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/generate-summary/`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ entries: inlineEntries, username }),
            }
        );
        if (!res.ok) throw new Error('Failed to generate summary');
        return res.json();
    }, [entries, meetingId, username]);

    return {
        entries,
        liveText,
        isListening,
        isSupported,
        startListening,
        stopListening,
        generateSummary,
    };
}
