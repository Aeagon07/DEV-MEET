import { useState, useEffect, useCallback } from 'react';

interface UseWhiteboardProps {
    meetingId: string;
    socket: any;
    userId: string;
}

export function useWhiteboard({ meetingId, socket, userId }: UseWhiteboardProps) {
    const [drawingData, setDrawingData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Load initial whiteboard session
    useEffect(() => {
        const loadWhiteboardSession = async () => {
            try {
                const response = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/whiteboard-session/`
                );
                if (response.ok) {
                    const data = await response.json();
                    setDrawingData(data.drawing_data || []);
                }
            } catch (error) {
                console.error('Error loading whiteboard session:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadWhiteboardSession();
    }, [meetingId]);

    // Listen for whiteboard updates from WebSocket
    useEffect(() => {
        if (!socket) return;

        const handleWhiteboardUpdate = (data: any) => {
            if (data.user_id !== userId) {
                if (data.drawing_data.type === 'clear') {
                    setDrawingData([]);
                } else {
                    setDrawingData((prev) => [...prev, data.drawing_data]);
                }
            }
        };

        socket.on('whiteboard_update', handleWhiteboardUpdate);

        return () => {
            socket.off('whiteboard_update', handleWhiteboardUpdate);
        };
    }, [socket, userId]);

    // Handle drawing update
    const handleDrawingUpdate = useCallback(
        (newData: any) => {
            let updatedData: any[];

            if (newData.type === 'clear') {
                updatedData = [];
                setDrawingData([]);
            } else {
                updatedData = [...drawingData, newData];
                setDrawingData(updatedData);
            }

            // Send update via WebSocket
            if (socket) {
                socket.emit('whiteboard_update', {
                    type: 'whiteboard_update',
                    drawing_data: newData,
                    user_id: userId,
                });
            }

            // Save to backend
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/whiteboard-session/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    drawing_data: updatedData,
                }),
            }).catch((error) => console.error('Error saving whiteboard:', error));
        },
        [socket, userId, drawingData, meetingId]
    );

    return {
        drawingData,
        isLoading,
        handleDrawingUpdate,
    };
}
