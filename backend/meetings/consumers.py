"""
WebSocket consumers for real-time communication
"""

import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import Meeting, MeetingParticipant


class MeetingConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for meeting room real-time communication
    Handles:
    - WebRTC signaling (offer, answer, ICE candidates)
    - Participant join/leave events
    - Code editor synchronization
    - Whiteboard synchronization
    """

    async def connect(self):
        """Handle WebSocket connection"""
        self.meeting_id = self.scope['url_route']['kwargs']['meeting_id']
        self.room_group_name = f'meeting_{self.meeting_id}'

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

        # Send connection confirmation
        await self.send(text_data=json.dumps({
            'type': 'connection_established',
            'message': 'Connected to meeting room'
        }))

    async def disconnect(self, close_code):
        """Handle WebSocket disconnection"""
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        """
        Receive message from WebSocket
        Routes different message types to appropriate handlers
        """
        try:
            data = json.loads(text_data)
            message_type = data.get('type')

            # Route message based on type
            if message_type == 'webrtc_offer':
                await self.handle_webrtc_offer(data)
            elif message_type == 'webrtc_answer':
                await self.handle_webrtc_answer(data)
            elif message_type == 'ice_candidate':
                await self.handle_ice_candidate(data)
            elif message_type == 'participant_joined':
                await self.handle_participant_joined(data)
            elif message_type == 'participant_left':
                await self.handle_participant_left(data)
            elif message_type == 'code_editor_update':
                await self.handle_code_editor_update(data)
            elif message_type == 'whiteboard_update':
                await self.handle_whiteboard_update(data)
            elif message_type == 'chat_message':
                await self.handle_chat_message(data)
            else:
                await self.send(text_data=json.dumps({
                    'type': 'error',
                    'message': f'Unknown message type: {message_type}'
                }))

        except json.JSONDecodeError:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Invalid JSON'
            }))
        except Exception as e:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': str(e)
            }))

    # WebRTC Signaling Handlers
    async def handle_webrtc_offer(self, data):
        """Handle WebRTC offer"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'webrtc_offer_message',
                'offer': data.get('offer'),
                'sender_id': data.get('sender_id'),
                'target_id': data.get('target_id'),
            }
        )

    async def webrtc_offer_message(self, event):
        """Send WebRTC offer to client"""
        # Only send to target peer
        if event.get('target_id') == self.scope.get('user_id'):
            await self.send(text_data=json.dumps({
                'type': 'webrtc_offer',
                'offer': event['offer'],
                'sender_id': event['sender_id'],
            }))

    async def handle_webrtc_answer(self, data):
        """Handle WebRTC answer"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'webrtc_answer_message',
                'answer': data.get('answer'),
                'sender_id': data.get('sender_id'),
                'target_id': data.get('target_id'),
            }
        )

    async def webrtc_answer_message(self, event):
        """Send WebRTC answer to client"""
        # Only send to target peer
        if event.get('target_id') == self.scope.get('user_id'):
            await self.send(text_data=json.dumps({
                'type': 'webrtc_answer',
                'answer': event['answer'],
                'sender_id': event['sender_id'],
            }))

    async def handle_ice_candidate(self, data):
        """Handle ICE candidate"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'ice_candidate_message',
                'candidate': data.get('candidate'),
                'sender_id': data.get('sender_id'),
                'target_id': data.get('target_id'),
            }
        )

    async def ice_candidate_message(self, event):
        """Send ICE candidate to client"""
        # Only send to target peer
        target_id = event.get('target_id')
        if target_id is None or target_id == self.scope.get('user_id'):
            await self.send(text_data=json.dumps({
                'type': 'ice_candidate',
                'candidate': event['candidate'],
                'sender_id': event['sender_id'],
            }))

    # Participant Management Handlers
    async def handle_participant_joined(self, data):
        """Handle participant join event"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'participant_joined_message',
                'user_id': data.get('user_id'),
                'username': data.get('username'),
            }
        )

    async def participant_joined_message(self, event):
        """Broadcast participant joined"""
        await self.send(text_data=json.dumps({
            'type': 'participant_joined',
            'user_id': event['user_id'],
            'username': event['username'],
        }))

    async def handle_participant_left(self, data):
        """Handle participant leave event"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'participant_left_message',
                'user_id': data.get('user_id'),
            }
        )

    async def participant_left_message(self, event):
        """Broadcast participant left"""
        await self.send(text_data=json.dumps({
            'type': 'participant_left',
            'user_id': event['user_id'],
        }))

    # Collaborative Features Handlers (Phase 2)
    async def handle_code_editor_update(self, data):
        """Handle code editor synchronization"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'code_editor_update_message',
                'content': data.get('content'),
                'cursor_position': data.get('cursor_position'),
                'user_id': data.get('user_id'),
            }
        )

    async def code_editor_update_message(self, event):
        """Broadcast code editor update"""
        await self.send(text_data=json.dumps({
            'type': 'code_editor_update',
            'content': event['content'],
            'cursor_position': event['cursor_position'],
            'user_id': event['user_id'],
        }))

    async def handle_whiteboard_update(self, data):
        """Handle whiteboard synchronization"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'whiteboard_update_message',
                'drawing_data': data.get('drawing_data'),
                'user_id': data.get('user_id'),
            }
        )

    async def whiteboard_update_message(self, event):
        """Broadcast whiteboard update"""
        await self.send(text_data=json.dumps({
            'type': 'whiteboard_update',
            'drawing_data': event['drawing_data'],
            'user_id': event['user_id'],
        }))

    # Chat Handler
    async def handle_chat_message(self, data):
        """Handle chat message"""
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'chat_message_broadcast',
                'message': data.get('message'),
                'user_id': data.get('user_id'),
                'username': data.get('username'),
                'timestamp': data.get('timestamp'),
            }
        )

    async def chat_message_broadcast(self, event):
        """Broadcast chat message"""
        await self.send(text_data=json.dumps({
            'type': 'chat_message',
            'message': event['message'],
            'user_id': event['user_id'],
            'username': event['username'],
            'timestamp': event['timestamp'],
        }))
