'use client';

import { Users, User } from 'lucide-react';

interface Participant {
    id: string;
    username: string;
    isActive: boolean;
}

interface ParticipantListProps {
    participants: Participant[];
    currentUserId: string;
}

export function ParticipantList({ participants, currentUserId }: ParticipantListProps) {
    const activeParticipants = participants.filter((p) => p.isActive);

    return (
        <div className="w-80 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                        Participants ({activeParticipants.length})
                    </h3>
                </div>
            </div>

            {/* Participant List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {activeParticipants.map((participant) => (
                    <div
                        key={participant.id}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                    >
                        <div className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                            <div className="font-medium text-gray-900 dark:text-white">
                                {participant.username}
                                {participant.id === currentUserId && (
                                    <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">(You)</span>
                                )}
                            </div>
                            <div className="text-xs text-green-600 dark:text-green-400">Active</div>
                        </div>
                    </div>
                ))}

                {activeParticipants.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No participants yet
                    </div>
                )}
            </div>
        </div>
    );
}
