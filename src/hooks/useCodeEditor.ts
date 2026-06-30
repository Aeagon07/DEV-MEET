import { useState, useEffect, useCallback, useRef } from 'react';

interface UseCodeEditorProps {
    meetingId: string;
    socket: any;
    userId: string;
}

export function useCodeEditor({ meetingId, socket, userId }: UseCodeEditorProps) {
    const [content, setContent] = useState('// Start coding together...');
    const [language, setLanguage] = useState('javascript');
    const [isLoading, setIsLoading] = useState(true);
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);

    // Load initial code session
    useEffect(() => {
        const loadCodeSession = async () => {
            try {
                const response = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/code-session/`
                );
                if (response.ok) {
                    const data = await response.json();
                    setContent(data.content || '// Start coding together...');
                    setLanguage(data.language || 'javascript');
                }
            } catch (error) {
                console.error('Error loading code session:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadCodeSession();
    }, [meetingId]);

    // Listen for code updates from WebSocket
    useEffect(() => {
        if (!socket) return;

        const handleCodeUpdate = (data: any) => {
            if (data.user_id !== userId) {
                setContent(data.content);
                if (data.language) {
                    setLanguage(data.language);
                }
            }
        };

        socket.on('code_editor_update', handleCodeUpdate);

        return () => {
            socket.off('code_editor_update', handleCodeUpdate);
        };
    }, [socket, userId]);

    // Handle code change with debouncing
    const handleCodeChange = useCallback(
        (value: string | undefined) => {
            if (value === undefined) return;

            setContent(value);

            // Clear existing timer
            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }

            // Send update after 500ms of no changes
            debounceTimer.current = setTimeout(() => {
                if (socket) {
                    socket.emit('code_editor_update', {
                        type: 'code_editor_update',
                        content: value,
                        language,
                        user_id: userId,
                    });
                }

                // Save to backend
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/code-session/`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        content: value,
                        language,
                    }),
                }).catch((error) => console.error('Error saving code:', error));
            }, 500);
        },
        [socket, userId, language, meetingId]
    );

    // Handle language change
    const handleLanguageChange = useCallback(
        (newLanguage: string) => {
            setLanguage(newLanguage);

            if (socket) {
                socket.emit('code_editor_update', {
                    type: 'code_editor_update',
                    content,
                    language: newLanguage,
                    user_id: userId,
                });
            }

            // Save to backend
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${meetingId}/code-session/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    content,
                    language: newLanguage,
                }),
            }).catch((error) => console.error('Error saving language:', error));
        },
        [socket, userId, content, meetingId]
    );

    return {
        content,
        language,
        isLoading,
        handleCodeChange,
        handleLanguageChange,
    };
}
