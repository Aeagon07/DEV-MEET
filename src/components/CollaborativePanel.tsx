'use client';

import { Lock, Unlock, Eye, Edit3, PenLine } from 'lucide-react';
import { Socket } from 'socket.io-client';
import { useState } from 'react';
import { CodeEditor } from './CodeEditor';
import { Whiteboard } from './Whiteboard';
import { useCodeEditor } from '@/hooks/useCodeEditor';
import { useWhiteboard } from '@/hooks/useWhiteboard';

export type PanelMode = 'edit' | 'view';

interface CollaborativePanelProps {
    panel: 'code' | 'whiteboard';
    meetingId: string;
    socket: Socket | null;
    userId: string;
    isHost: boolean;
    mode: PanelMode;
    onModeChange: (mode: PanelMode) => void;
}

export function CollaborativePanel({
    panel,
    meetingId,
    socket,
    userId,
    isHost,
    mode,
    onModeChange,
}: CollaborativePanelProps) {
    const { content, language, handleCodeChange, handleLanguageChange } = useCodeEditor({
        meetingId,
        socket,
        userId,
    });

    const { drawingData, handleDrawingUpdate } = useWhiteboard({
        meetingId,
        socket,
        userId,
    });

    // Host's own draw lock — separate from participant mode
    const [hostDrawLocked, setHostDrawLocked] = useState(false);

    const participantsReadOnly = mode === 'view';

    // Can participants edit?
    const participantCanDraw = !participantsReadOnly;
    // Can host draw?
    const hostCanDraw = !hostDrawLocked;

    const whiteboardUpdate = isHost
        ? (hostCanDraw ? handleDrawingUpdate : undefined)
        : (participantCanDraw ? handleDrawingUpdate : undefined);

    const codeChange = isHost
        ? handleCodeChange
        : (participantCanDraw ? handleCodeChange : undefined);

    const langChange = isHost
        ? handleLanguageChange
        : (participantCanDraw ? handleLanguageChange : undefined);

    return (
        <div className="flex flex-col h-full">
            {/* Panel header */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-gray-800/80 border-b border-white/5 shrink-0 flex-wrap gap-2">
                <span className="text-white text-sm font-medium">
                    {panel === 'code' ? 'Code Editor' : 'Whiteboard'}
                </span>

                {isHost ? (
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Host's own draw lock */}
                        <button
                            onClick={() => setHostDrawLocked(v => !v)}
                            title={hostDrawLocked ? 'Your drawing is locked — click to unlock' : 'Click to lock your own drawing'}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all
                                ${hostDrawLocked
                                    ? 'bg-red-700/80 text-white'
                                    : 'bg-emerald-700/80 text-white hover:bg-emerald-600'}`}
                        >
                            {hostDrawLocked ? <Lock className="w-3 h-3" /> : <PenLine className="w-3 h-3" />}
                            {hostDrawLocked ? 'You: Locked' : 'You: Drawing'}
                        </button>

                        <div className="w-px h-4 bg-gray-600" />

                        {/* Participant mode toggle */}
                        <span className="text-gray-400 text-xs">Students:</span>
                        <button
                            onClick={() => onModeChange('edit')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all
                                ${mode === 'edit' ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                        >
                            <Edit3 className="w-3 h-3" />
                            Can Edit
                        </button>
                        <button
                            onClick={() => onModeChange('view')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all
                                ${mode === 'view' ? 'bg-amber-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                        >
                            <Eye className="w-3 h-3" />
                            View Only
                        </button>
                    </div>
                ) : (
                    // Non-host: show current mode
                    <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs
                        ${participantsReadOnly ? 'bg-amber-800/40 text-amber-300' : 'bg-emerald-800/40 text-emerald-300'}`}>
                        {participantsReadOnly ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        {participantsReadOnly ? 'View Only' : 'Can Edit'}
                    </div>
                )}
            </div>

            {/* Panel content */}
            <div className="flex-1 overflow-hidden">
                {panel === 'code' ? (
                    <CodeEditor
                        content={content}
                        language={language}
                        onChange={codeChange}
                        onLanguageChange={langChange}
                    />
                ) : (
                    <Whiteboard
                        drawingData={drawingData}
                        onDrawingUpdate={whiteboardUpdate}
                    />
                )}
            </div>
        </div>
    );
}
