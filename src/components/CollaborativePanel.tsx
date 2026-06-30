'use client';

import { Lock, Unlock, Eye, Edit3 } from 'lucide-react';
import { Socket } from 'socket.io-client';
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

    const isReadOnly = mode === 'view';

    return (
        <div className="flex flex-col h-full">
            {/* Panel header */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-gray-800/80 border-b border-white/5 shrink-0">
                <span className="text-white text-sm font-medium">
                    {panel === 'code' ? 'Code Editor' : 'Whiteboard'}
                </span>

                {/* Host: permission toggle */}
                {isHost ? (
                    <div className="flex items-center gap-1.5">
                        <span className="text-gray-400 text-xs mr-1">Participants:</span>
                        <button
                            onClick={() => onModeChange('edit')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all
                                ${mode === 'edit' ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                        >
                            <Edit3 className="w-3 h-3" />
                            Edit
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
                        ${isReadOnly ? 'bg-amber-800/40 text-amber-300' : 'bg-emerald-800/40 text-emerald-300'}`}>
                        {isReadOnly ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        {isReadOnly ? 'View Only' : 'Can Edit'}
                    </div>
                )}
            </div>

            {/* Panel content */}
            <div className="flex-1 overflow-hidden">
                {panel === 'code' ? (
                    <CodeEditor
                        content={content}
                        language={language}
                        onChange={isReadOnly && !isHost ? undefined : handleCodeChange}
                        onLanguageChange={isReadOnly && !isHost ? undefined : handleLanguageChange}
                    />
                ) : (
                    <Whiteboard
                        drawingData={drawingData}
                        onDrawingUpdate={isReadOnly && !isHost ? undefined : handleDrawingUpdate}
                    />
                )}
            </div>
        </div>
    );
}
