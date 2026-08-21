'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { VideoGrid } from '@/components/VideoGrid';
import { VideoControls, RightPanel } from '@/components/VideoControls';
import { ParticipantList } from '@/components/ParticipantList';
import { CollaborativePanel, PanelMode } from '@/components/CollaborativePanel';
import { TranscriptPanel } from '@/components/TranscriptPanel';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useWebRTC } from '@/hooks/useWebRTC';
import { useTranscription } from '@/hooks/useTranscription';
import { Video, Loader2, Link as LinkIcon, Check, Edit2, X } from 'lucide-react';

export default function MeetingPage() {
    const params = useParams();
    const router = useRouter();
    const meetingId = params.id as string;
    const { user } = useUser();

    const [userId] = useState(() => `user-${Math.random().toString(36).substr(2, 9)}`);
    const [isHost] = useState(() => {
        if (typeof window !== 'undefined') {
            const key = `host_${meetingId}`;
            const stored = sessionStorage.getItem(key);
            if (stored === 'true') return true;   // already host in this session (e.g. after refresh)
            if (!stored) {
                sessionStorage.setItem(key, 'true');
                return true;                        // first person to open this meeting
            }
        }
        return false;
    });

    const [username, setUsername] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('devmeet_username') || `User ${Math.floor(Math.random() * 1000)}`;
        }
        return `User ${Math.floor(Math.random() * 1000)}`;
    });

    // Auto-set username from Clerk profile (Google/social login name)
    useEffect(() => {
        if (user) {
            const clerkName =
                user.fullName ||
                user.firstName ||
                user.emailAddresses?.[0]?.emailAddress?.split('@')[0] ||
                null;
            if (clerkName) {
                setUsername(clerkName);
                setTempUsername(clerkName);
                localStorage.setItem('devmeet_username', clerkName);
            }
        }
    }, [user]);

    const [isEditingName, setIsEditingName] = useState(false);
    const [tempUsername, setTempUsername] = useState(username);
    const [linkCopied, setLinkCopied] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [meetingData, setMeetingData] = useState<any>(null);

    // Panel state
    const [activePanel, setActivePanel] = useState<RightPanel>(null);
    const [codeMode, setCodeMode] = useState<PanelMode>('edit');
    const [whiteboardMode, setWhiteboardMode] = useState<PanelMode>('edit');

    // Resizable panel
    const [panelWidth, setPanelWidth] = useState(360);
    const isResizing = useRef(false);
    const cleanupRef = useRef(false);

    const startResize = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        isResizing.current = true;
        const onMove = (ev: MouseEvent) => {
            if (!isResizing.current) return;
            const newW = window.innerWidth - ev.clientX;
            setPanelWidth(Math.min(Math.max(newW, 280), 900));
        };
        const onUp = () => { isResizing.current = false; window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    }, []);

    const { socket, isConnected, participants } = useWebSocket({ meetingId, userId, username });

    const {
        localStream,
        screenShareStream,
        remoteStreams,
        isAudioEnabled,
        isVideoEnabled,
        isScreenSharing,
        toggleAudio,
        toggleVideo,
        startScreenShare,
        stopScreenShare,
    } = useWebRTC({ socket, userId, meetingId });

    // Transcription — active whenever the transcript panel is open
    const {
        entries: transcriptEntries,
        liveText,
        isListening,
        isSupported: transcriptionSupported,
        generateSummary,
    } = useTranscription({
        meetingId,
        username,
        enabled: activePanel === 'transcript',
    });

    useEffect(() => {
        const fetchMeeting = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/`);
                if (res.ok) setMeetingData(await res.json());
            } catch (e) { }
            finally { setIsLoading(false); }
        };
        fetchMeeting();
    }, [meetingId]);

    useEffect(() => {
        if (meetingId && userId) {
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/join/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId }),
            }).catch(() => { });
        }
    }, [meetingId, userId]);

    useEffect(() => {
        return () => {
            if (!cleanupRef.current) {
                cleanupRef.current = true;
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/leave/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user_id: userId }),
                    keepalive: true,
                }).catch(() => { });
            }
        };
    }, [meetingId, userId]);

    const copyMeetingLink = async () => {
        try {
            await navigator.clipboard.writeText(`${window.location.origin}/meeting/${meetingId}`);
            setLinkCopied(true);
            setTimeout(() => setLinkCopied(false), 2000);
        } catch (e) { }
    };

    const updateUsername = () => {
        if (tempUsername.trim()) {
            setUsername(tempUsername.trim());
            localStorage.setItem('devmeet_username', tempUsername.trim());
            setIsEditingName(false);
        }
    };

    const handleLeave = async () => {
        try {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/leave/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId }),
            });
        } catch (e) { }
        router.push('/');
    };

    const allParticipants = [{ id: userId, username, isActive: true }, ...participants];

    const panelTitle = {
        participants: `Participants (${allParticipants.length})`,
        code: 'Code Editor',
        whiteboard: 'Whiteboard',
        transcript: 'Live Transcript',
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mx-auto mb-3" />
                    <p className="text-gray-400 text-sm">Joining meeting...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen bg-gray-900 flex flex-col overflow-hidden">
            {/* Minimal Header */}
            <div className="flex items-center justify-between px-5 py-2.5 border-b border-white/5 shrink-0">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Video className="w-4 h-4 text-emerald-500" />
                        <span className="text-white text-sm font-semibold">
                            {meetingData?.title || 'Meeting'}
                        </span>
                        {isHost && (
                            <span className="px-1.5 py-0.5 bg-emerald-600/30 text-emerald-400 text-[10px] rounded font-medium">Host</span>
                        )}
                    </div>

                    {/* Username editor */}
                    {isEditingName ? (
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                value={tempUsername}
                                onChange={(e) => setTempUsername(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && updateUsername()}
                                className="px-2 py-1 bg-gray-800 text-white rounded border border-gray-600 focus:border-emerald-500 outline-none text-xs w-36"
                                autoFocus
                            />
                            <button onClick={updateUsername} className="px-2 py-1 bg-emerald-600 text-white rounded text-xs">Save</button>
                            <button onClick={() => { setIsEditingName(false); setTempUsername(username); }} className="text-gray-400 hover:text-white">
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => { setIsEditingName(true); setTempUsername(username); }}
                            className="flex items-center gap-1.5 px-2 py-1 bg-gray-800 rounded text-gray-300 text-xs hover:bg-gray-700 transition"
                        >
                            <span>{username}</span>
                            <Edit2 className="w-3 h-3 opacity-50" />
                        </button>
                    )}
                </div>

                <button
                    onClick={copyMeetingLink}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white rounded-lg text-xs transition"
                >
                    {linkCopied
                        ? <><Check className="w-3.5 h-3.5 text-emerald-400" /><span className="text-emerald-400">Copied!</span></>
                        : <><LinkIcon className="w-3.5 h-3.5" /><span>Copy Link</span></>
                    }
                </button>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex overflow-hidden">

                {/* Video Grid */}
                <div className="flex-1 overflow-hidden">
                    <VideoGrid
                        localStream={localStream}
                        screenShareStream={screenShareStream}
                        remoteStreams={remoteStreams}
                        isVideoEnabled={isVideoEnabled}
                        isScreenSharing={isScreenSharing}
                    />
                </div>

                {/* Right Panel */}
                {activePanel && (
                    <>
                    {/* Drag Handle */}
                    <div
                        onMouseDown={startResize}
                        className="w-1.5 shrink-0 cursor-col-resize hover:bg-emerald-500/60 bg-white/5 transition-colors group flex items-center justify-center"
                        title="Drag to resize panel"
                    >
                        <div className="w-0.5 h-8 bg-gray-600 rounded group-hover:bg-emerald-400 transition-colors" />
                    </div>
                    <div
                        className="border-l border-white/5 flex flex-col shrink-0 overflow-hidden"
                        style={{ background: '#111827', width: `${panelWidth}px` }}
                    >
                        {/* Panel header */}
                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5 shrink-0">
                            <span className="text-white text-sm font-medium">
                                {panelTitle[activePanel]}
                            </span>
                            <button onClick={() => setActivePanel(null)} className="text-gray-400 hover:text-white transition">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Panel content */}
                        <div className="flex-1 overflow-hidden">
                            {activePanel === 'participants' && (
                                <ParticipantList
                                    participants={allParticipants}
                                    currentUserId={userId}
                                />
                            )}
                            {activePanel === 'transcript' && (
                                <TranscriptPanel
                                    entries={transcriptEntries}
                                    liveText={liveText}
                                    isListening={isListening}
                                    isSupported={transcriptionSupported}
                                    username={username}
                                    onGenerateSummary={generateSummary}
                                />
                            )}
                            {(activePanel === 'code' || activePanel === 'whiteboard') && (
                                <CollaborativePanel
                                    panel={activePanel}
                                    meetingId={meetingId}
                                    socket={socket}
                                    userId={userId}
                                    isHost={isHost}
                                    mode={activePanel === 'code' ? codeMode : whiteboardMode}
                                    onModeChange={(m) => {
                                        if (activePanel === 'code') setCodeMode(m);
                                        else setWhiteboardMode(m);
                                    }}
                                />
                            )}
                        </div>
                    </div>
                    </>
                )}
            </div>

            {/* Controls bar */}
            <VideoControls
                isAudioEnabled={isAudioEnabled}
                isVideoEnabled={isVideoEnabled}
                isScreenSharing={isScreenSharing}
                participantCount={allParticipants.length}
                activePanel={activePanel}
                onToggleAudio={toggleAudio}
                onToggleVideo={toggleVideo}
                onToggleScreenShare={() => isScreenSharing ? stopScreenShare() : startScreenShare()}
                onSetPanel={setActivePanel}
                onLeave={handleLeave}
            />
        </div>
    );
}
