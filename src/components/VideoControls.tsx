'use client';

import { Mic, MicOff, Video, VideoOff, Monitor, MonitorOff, PhoneOff, Users, Code, Palette, FileText } from 'lucide-react';

export type RightPanel = 'participants' | 'code' | 'whiteboard' | 'transcript' | null;

interface VideoControlsProps {
    isAudioEnabled: boolean;
    isVideoEnabled: boolean;
    isScreenSharing: boolean;
    participantCount?: number;
    activePanel: RightPanel;
    onToggleAudio: () => void;
    onToggleVideo: () => void;
    onToggleScreenShare: () => void;
    onSetPanel: (panel: RightPanel) => void;
    onLeave: () => void;
}

export function VideoControls({
    isAudioEnabled,
    isVideoEnabled,
    isScreenSharing,
    participantCount = 1,
    activePanel,
    onToggleAudio,
    onToggleVideo,
    onToggleScreenShare,
    onSetPanel,
    onLeave,
}: VideoControlsProps) {

    const togglePanel = (panel: RightPanel) => {
        onSetPanel(activePanel === panel ? null : panel);
    };

    return (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50">
            <div className="flex items-center gap-2 px-5 py-3 bg-gray-900/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/10">

                {/* Mic */}
                <ControlBtn
                    onClick={onToggleAudio}
                    isActive={isAudioEnabled}
                    activeClass="bg-gray-700 hover:bg-gray-600"
                    inactiveClass="bg-red-600 hover:bg-red-700"
                    title={isAudioEnabled ? 'Mute' : 'Unmute'}
                >
                    {isAudioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </ControlBtn>

                {/* Camera */}
                <ControlBtn
                    onClick={onToggleVideo}
                    isActive={isVideoEnabled}
                    activeClass="bg-gray-700 hover:bg-gray-600"
                    inactiveClass="bg-red-600 hover:bg-red-700"
                    title={isVideoEnabled ? 'Stop Video' : 'Start Video'}
                >
                    {isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                </ControlBtn>

                {/* Screen Share */}
                <ControlBtn
                    onClick={onToggleScreenShare}
                    isActive={!isScreenSharing}
                    activeClass="bg-gray-700 hover:bg-gray-600"
                    inactiveClass="bg-emerald-600 hover:bg-emerald-700"
                    title={isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
                >
                    {isScreenSharing ? <MonitorOff className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                </ControlBtn>

                <Divider />

                {/* Participants */}
                <PanelBtn
                    label={String(participantCount)}
                    icon={<Users className="w-5 h-5" />}
                    isOpen={activePanel === 'participants'}
                    onClick={() => togglePanel('participants')}
                    title="Participants"
                />

                {/* Code Editor */}
                <PanelBtn
                    label="Code"
                    icon={<Code className="w-5 h-5" />}
                    isOpen={activePanel === 'code'}
                    onClick={() => togglePanel('code')}
                    title="Code Editor"
                />

                {/* Whiteboard */}
                <PanelBtn
                    label="Board"
                    icon={<Palette className="w-5 h-5" />}
                    isOpen={activePanel === 'whiteboard'}
                    onClick={() => togglePanel('whiteboard')}
                    title="Whiteboard"
                />

                {/* Transcript */}
                <PanelBtn
                    label="Transcript"
                    icon={<FileText className="w-5 h-5" />}
                    isOpen={activePanel === 'transcript'}
                    onClick={() => togglePanel('transcript')}
                    title="Live Transcript & AI Summary"
                />

                <Divider />

                {/* Leave */}
                <button
                    onClick={onLeave}
                    className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-all"
                >
                    Leave
                </button>
            </div>
        </div>
    );
}

function ControlBtn({
    onClick,
    isActive,
    activeClass,
    inactiveClass,
    title,
    children,
}: {
    onClick: () => void;
    isActive: boolean;
    activeClass: string;
    inactiveClass: string;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <button
            onClick={onClick}
            title={title}
            className={`p-3 rounded-xl transition-all text-white ${isActive ? activeClass : inactiveClass}`}
        >
            {children}
        </button>
    );
}

function PanelBtn({
    label,
    icon,
    isOpen,
    onClick,
    title,
}: {
    label: string;
    icon: React.ReactNode;
    isOpen: boolean;
    onClick: () => void;
    title: string;
}) {
    return (
        <button
            onClick={onClick}
            title={title}
            className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all text-white
                ${isOpen ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-gray-700 hover:bg-gray-600'}`}
        >
            {icon}
            <span className="text-[10px] leading-none opacity-80">{label}</span>
        </button>
    );
}

function Divider() {
    return <div className="h-8 w-px bg-white/10 mx-1" />;
}
