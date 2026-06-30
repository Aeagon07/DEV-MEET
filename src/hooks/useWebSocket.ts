'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseWebSocketProps {
    meetingId: string;
    userId: string;
    username: string;
}

export function useWebSocket({ meetingId, userId, username }: UseWebSocketProps) {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [participants, setParticipants] = useState<any[]>([]);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        // Create Socket.IO connection
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:8000';
        const newSocket = io(wsUrl, {
            path: `/ws/meeting/${meetingId}/`,
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5,
        });

        socketRef.current = newSocket;
        setSocket(newSocket);

        // Connection event handlers
        newSocket.on('connect', () => {
            console.log('Socket.IO connected');
            setIsConnected(true);

            // Announce joining
            newSocket.emit('participant_joined', {
                user_id: userId,
                username: username,
            });
        });

        newSocket.on('disconnect', () => {
            console.log('Socket.IO disconnected');
            setIsConnected(false);
        });

        newSocket.on('connect_error', (error) => {
            console.error('Socket.IO connection error:', error);
            setIsConnected(false);
        });

        // Listen for participant updates
        newSocket.on('participants_update', (data: any) => {
            console.log('Participants update:', data);
            setParticipants(data.participants || []);
        });

        // Cleanup on unmount
        return () => {
            if (socketRef.current) {
                socketRef.current.emit('participant_left', { user_id: userId });
                socketRef.current.disconnect();
            }
        };
    }, [meetingId, userId, username]);

    const sendMessage = useCallback((message: any) => {
        if (socketRef.current && socketRef.current.connected) {
            socketRef.current.emit('message', message);
        }
    }, []);

    return {
        socket,
        isConnected,
        participants,
        sendMessage,
    };
}
