'use client';

import { useEffect, useRef, useState } from 'react';
import { User, MonitorPlay } from 'lucide-react';

interface VideoGridProps {
    localStream: MediaStream | null;
    screenShareStream: MediaStream | null;
    remoteStreams: Map<string, MediaStream>;
    isVideoEnabled: boolean;
    isScreenSharing: boolean;
}

/** Polls audio level from a MediaStream and returns true when speaking */
function useSpeaking(stream: MediaStream | null): boolean {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const rafRef = useRef<number | null>(null);
    const contextRef = useRef<AudioContext | null>(null);

    useEffect(() => {
        if (!stream) {
            setIsSpeaking(false);
            return;
        }

        const audioTracks = stream.getAudioTracks();
        if (!audioTracks.length) return;

        let stopped = false;

        // Resume or create AudioContext (browsers require a user gesture first)
        const ctx = new AudioContext();
        contextRef.current = ctx;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.4;

        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        let speakingFrames = 0;

        const check = () => {
            if (stopped) return;
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / data.length;
            if (avg > 8) {
                speakingFrames = Math.min(speakingFrames + 1, 6);
            } else {
                speakingFrames = Math.max(speakingFrames - 1, 0);
            }
            // Speaking = sustained signal above threshold, stops after settling
            setIsSpeaking(speakingFrames >= 3);
            rafRef.current = requestAnimationFrame(check);
        };

        rafRef.current = requestAnimationFrame(check);

        return () => {
            stopped = true;
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            source.disconnect();
            ctx.close();
        };
    }, [stream]);

    return isSpeaking;
}

/** A single video tile with green speaking border */
function VideoTile({
    stream,
    muted = false,
    label,
    isVideoEnabled = true,
}: {
    stream: MediaStream | null;
    muted?: boolean;
    label: string;
    isVideoEnabled?: boolean;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    // Always analyze audio — muted only silences <video> playback, not the analyser
    const isSpeaking = useSpeaking(stream);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div
            className={`relative bg-gray-800 rounded-xl overflow-hidden w-full h-full min-h-0 transition-all duration-150
                ${isSpeaking ? 'ring-[3px] ring-emerald-400 shadow-[0_0_12px_2px_rgba(52,211,153,0.35)]' : 'ring-[3px] ring-transparent'}`}
        >
            {isVideoEnabled && stream ? (
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted={muted}
                    className="w-full h-full object-cover"
                    style={muted ? { transform: 'scaleX(-1)' } : undefined}
                />
            ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-700 to-gray-800">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all duration-150
                        ${isSpeaking ? 'border-emerald-400 bg-emerald-600/30' : 'border-gray-600 bg-gray-700/30'}`}>
                        <User className={`w-8 h-8 ${isSpeaking ? 'text-emerald-400' : 'text-gray-400'}`} />
                    </div>
                </div>
            )}

            {/* Name label with speaking indicator dot */}
            <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-0.5 bg-black/60 backdrop-blur-sm rounded text-white text-xs font-medium">
                {isSpeaking && (
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                )}
                {label}
            </div>
        </div>
    );
}

export function VideoGrid({
    localStream,
    screenShareStream,
    remoteStreams,
    isVideoEnabled,
    isScreenSharing,
}: VideoGridProps) {
    const screenRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (screenRef.current && screenShareStream) {
            screenRef.current.srcObject = screenShareStream;
        }
    }, [screenShareStream]);

    const totalParticipants = 1 + remoteStreams.size;

    // ── SCREEN SHARE LAYOUT ──────────────────────────────────────────────────
    if (isScreenSharing && screenShareStream) {
        return (
            <div className="w-full h-full flex flex-col gap-2 p-3 pb-24">
                {/* Main screen */}
                <div className="flex-1 bg-gray-950 rounded-xl overflow-hidden relative min-h-0">
                    <video
                        ref={screenRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2 py-1 bg-black/60 backdrop-blur-sm rounded text-white text-xs font-medium">
                        <MonitorPlay className="w-3.5 h-3.5 text-emerald-400" />
                        You are presenting
                    </div>
                </div>

                {/* Participant thumbnails */}
                <div className="h-28 flex gap-2 shrink-0">
                    <VideoTile stream={localStream} muted label="You" isVideoEnabled={isVideoEnabled} />
                    {Array.from(remoteStreams.entries()).map(([uid, stream]) => (
                        <div key={uid} className="w-44 shrink-0 h-full">
                            <VideoTile stream={stream} label="Participant" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // ── NORMAL GRID LAYOUT ───────────────────────────────────────────────────
    const getGridStyle = (): React.CSSProperties => {
        if (totalParticipants === 1) return { gridTemplateColumns: '1fr', gridTemplateRows: '1fr' };
        if (totalParticipants === 2) return { gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr' };
        if (totalParticipants <= 4) return { gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr' };
        if (totalParticipants <= 6) return { gridTemplateColumns: '1fr 1fr 1fr', gridTemplateRows: '1fr 1fr' };
        return { gridTemplateColumns: '1fr 1fr 1fr', gridTemplateRows: '1fr 1fr 1fr' };
    };

    return (
        <div
            className="w-full h-full p-3 pb-24"
            style={{ display: 'grid', gap: '8px', ...getGridStyle() }}
        >
            <VideoTile
                stream={localStream}
                muted
                label="You"
                isVideoEnabled={isVideoEnabled}
            />
            {Array.from(remoteStreams.entries()).map(([uid, stream]) => (
                <VideoTile key={uid} stream={stream} label="Participant" />
            ))}
        </div>
    );
}
