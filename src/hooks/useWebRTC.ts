'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import SimplePeer from 'simple-peer';

interface UseWebRTCProps {
    socket: Socket | null;
    userId: string;
    meetingId: string;
}

interface PeerConnection {
    peer: SimplePeer.Instance;
    stream?: MediaStream;
}

export function useWebRTC({ socket, userId, meetingId }: UseWebRTCProps) {
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [screenShareStream, setScreenShareStream] = useState<MediaStream | null>(null);
    const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false);

    const peersRef = useRef<Map<string, PeerConnection>>(new Map());
    const localStreamRef = useRef<MediaStream | null>(null);
    const screenStreamRef = useRef<MediaStream | null>(null);

    const iceServers = {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            // Add TURN if credentials are provided
            ...(process.env.NEXT_PUBLIC_TURN_URL ? [{
                urls: process.env.NEXT_PUBLIC_TURN_URL,
                username: process.env.NEXT_PUBLIC_TURN_USERNAME || '',
                credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL || '',
            }] : []),
        ],
    };

    const initializeMedia = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
            });
            localStreamRef.current = stream;
            setLocalStream(stream);
            return stream;
        } catch (error) {
            console.error('Error accessing media devices:', error);
            throw error;
        }
    }, []);

    const createPeer = useCallback(
        (targetUserId: string, initiator: boolean, stream: MediaStream) => {
            const peer = new SimplePeer({
                initiator,
                trickle: true,
                stream,
                config: iceServers,
            });

            peer.on('signal', (signal) => {
                if (socket && socket.connected) {
                    socket.emit('message', JSON.stringify({
                        type: initiator ? 'webrtc_offer' : 'webrtc_answer',
                        [initiator ? 'offer' : 'answer']: signal,
                        sender_id: userId,
                        target_id: targetUserId,
                    }));
                }
            });

            peer.on('stream', (remoteStream) => {
                setRemoteStreams((prev) => {
                    const newMap = new Map(prev);
                    newMap.set(targetUserId, remoteStream);
                    return newMap;
                });
            });

            peer.on('error', (err) => console.error('Peer error:', err));

            peer.on('close', () => {
                peersRef.current.delete(targetUserId);
                setRemoteStreams((prev) => {
                    const newMap = new Map(prev);
                    newMap.delete(targetUserId);
                    return newMap;
                });
            });

            peersRef.current.set(targetUserId, { peer, stream: undefined });
            return peer;
        },
        [socket, userId]
    );

    useEffect(() => {
        if (!socket || !localStreamRef.current) return;

        const handleMessage = (data: any) => {
            try {
                const parsed = typeof data === 'string' ? JSON.parse(data) : data;
                switch (parsed.type) {
                    case 'participant_joined':
                        if (parsed.user_id !== userId) {
                            createPeer(parsed.user_id, true, localStreamRef.current!);
                        }
                        break;
                    case 'webrtc_offer':
                        if (parsed.target_id === userId) {
                            const peer = createPeer(parsed.sender_id, false, localStreamRef.current!);
                            peer.signal(parsed.offer);
                        }
                        break;
                    case 'webrtc_answer':
                        if (parsed.target_id === userId) {
                            const pc = peersRef.current.get(parsed.sender_id);
                            if (pc) pc.peer.signal(parsed.answer);
                        }
                        break;
                    case 'ice_candidate':
                        if (parsed.target_id === userId || !parsed.target_id) {
                            const pc = peersRef.current.get(parsed.sender_id);
                            if (pc) pc.peer.signal(parsed.candidate);
                        }
                        break;
                    case 'participant_left':
                        const pc = peersRef.current.get(parsed.user_id);
                        if (pc) {
                            pc.peer.destroy();
                            peersRef.current.delete(parsed.user_id);
                        }
                        setRemoteStreams((prev) => {
                            const newMap = new Map(prev);
                            newMap.delete(parsed.user_id);
                            return newMap;
                        });
                        break;
                }
            } catch (error) {
                console.error('Error handling WebSocket message:', error);
            }
        };

        socket.on('message', handleMessage);
        return () => { socket.off('message', handleMessage); };
    }, [socket, userId, createPeer]);

    // Toggle audio — simple enable/disable
    const toggleAudio = useCallback(() => {
        if (localStreamRef.current) {
            const audioTrack = localStreamRef.current.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsAudioEnabled(audioTrack.enabled);
            }
        }
    }, []);

    // Toggle video — stop track on disable, re-acquire on enable (fixes camera not coming back)
    const toggleVideo = useCallback(async () => {
        if (!localStreamRef.current) return;

        if (isVideoEnabled) {
            // Turn OFF — stop the track so the camera light turns off
            const videoTrack = localStreamRef.current.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.stop();
                localStreamRef.current.removeTrack(videoTrack);
            }
            setIsVideoEnabled(false);
        } else {
            // Turn ON — re-acquire camera
            try {
                const newStream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 1280 }, height: { ideal: 720 } },
                });
                const newVideoTrack = newStream.getVideoTracks()[0];
                localStreamRef.current.addTrack(newVideoTrack);

                // Replace track in all peer connections
                peersRef.current.forEach((pc) => {
                    const sender = (pc.peer as any)._pc
                        ?.getSenders()
                        .find((s: RTCRtpSender) => s.track?.kind === 'video' || s.track === null);
                    if (sender) {
                        sender.replaceTrack(newVideoTrack).catch(() => { });
                    }
                });

                // Trigger re-render of local stream
                setLocalStream(null);
                setTimeout(() => setLocalStream(localStreamRef.current), 10);
                setIsVideoEnabled(true);
            } catch (err) {
                console.error('Error re-acquiring camera:', err);
            }
        }
    }, [isVideoEnabled]);

    // Start screen sharing
    const startScreenShare = useCallback(async () => {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false,
            });

            screenStreamRef.current = screenStream;
            setScreenShareStream(screenStream);

            const videoTrack = screenStream.getVideoTracks()[0];

            // Replace video track in all peers
            peersRef.current.forEach((pc) => {
                const sender = (pc.peer as any)._pc
                    ?.getSenders()
                    .find((s: RTCRtpSender) => s.track?.kind === 'video');
                if (sender) sender.replaceTrack(videoTrack);
            });

            setIsScreenSharing(true);

            videoTrack.onended = () => stopScreenShare();
        } catch (error) {
            console.error('Error starting screen share:', error);
        }
    }, []);

    // Stop screen sharing
    const stopScreenShare = useCallback(() => {
        if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach((t) => t.stop());
            screenStreamRef.current = null;
            setScreenShareStream(null);
        }

        if (localStreamRef.current) {
            const videoTrack = localStreamRef.current.getVideoTracks()[0];
            peersRef.current.forEach((pc) => {
                const sender = (pc.peer as any)._pc
                    ?.getSenders()
                    .find((s: RTCRtpSender) => s.track?.kind === 'video');
                if (sender && videoTrack) sender.replaceTrack(videoTrack);
            });
        }

        setIsScreenSharing(false);
    }, []);

    useEffect(() => {
        initializeMedia();
        return () => {
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach((t) => t.stop());
            }
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach((t) => t.stop());
            }
            peersRef.current.forEach((pc) => pc.peer.destroy());
            peersRef.current.clear();
        };
    }, [initializeMedia]);

    return {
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
    };
}
