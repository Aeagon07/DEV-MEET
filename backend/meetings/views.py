"""
REST API Views for DevMeet
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import (
    Meeting, MeetingParticipant, Transcript, ActionItem, TechnicalDecision,
    MeetingSummary, CodeSession, WhiteboardSession, CodeSnapshot, WhiteboardSnapshot
)
from .serializers import (
    MeetingSerializer, MeetingCreateSerializer, MeetingParticipantSerializer,
    TranscriptSerializer, ActionItemSerializer, TechnicalDecisionSerializer,
    MeetingSummarySerializer, CodeSessionSerializer, WhiteboardSessionSerializer,
    CodeSnapshotSerializer, WhiteboardSnapshotSerializer
)
from .ai_service import generate_summary as ai_generate_summary


class MeetingViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Meeting CRUD operations
    """
    queryset = Meeting.objects.all()
    permission_classes = [AllowAny]  # For development; add authentication in production

    def get_serializer_class(self):
        if self.action == 'create':
            return MeetingCreateSerializer
        return MeetingSerializer

    def perform_create(self, serializer):
        from .models import User
        host, _ = User.objects.get_or_create(
            username='default_host',
            defaults={'email': 'host@devmeet.ai'}
        )
        meeting = serializer.save(host=host)
        # Set password if provided
        raw_password = self.request.data.get('password', '')
        if raw_password:
            meeting.set_password(raw_password)

    @action(detail=True, methods=['post'])
    def join(self, request, pk=None):
        """
        Join a meeting
        POST /api/meetings/{id}/join/
        """
        meeting = self.get_object()

        user_id = request.data.get('user_id')
        if not user_id:
            return Response(
                {'error': 'user_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Password check
        if meeting.is_password_protected:
            provided = request.data.get('password', '')
            if not meeting.check_password(provided):
                return Response(
                    {'error': 'Incorrect meeting password.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        # Start meeting if not already started
        if meeting.status == 'scheduled':
            meeting.start()

        # Create or update participant
        participant, created = MeetingParticipant.objects.get_or_create(
            meeting=meeting,
            user_id=user_id,
            defaults={'is_active': True}
        )

        if not created and not participant.is_active:
            participant.is_active = True
            participant.save()

        serializer = MeetingParticipantSerializer(participant)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def leave(self, request, pk=None):
        """
        Leave a meeting
        POST /api/meetings/{id}/leave/
        """
        meeting = self.get_object()
        user_id = request.data.get('user_id')
        
        if not user_id:
            return Response(
                {'error': 'user_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            participant = MeetingParticipant.objects.get(
                meeting=meeting,
                user_id=user_id,
                is_active=True
            )
            participant.leave()
            
            # End meeting if no active participants
            active_count = meeting.participants.filter(is_active=True).count()
            if active_count == 0 and meeting.status == 'active':
                meeting.end()

            return Response({'message': 'Left meeting successfully'}, status=status.HTTP_200_OK)
        except MeetingParticipant.DoesNotExist:
            return Response(
                {'error': 'Participant not found'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['post'], url_path='verify-password')
    def verify_password(self, request, pk=None):
        """
        POST /api/meetings/{id}/verify-password/
        Check if a password is correct before joining.
        Returns {valid: true/false, is_password_protected: bool}
        """
        meeting = self.get_object()
        provided = request.data.get('password', '')
        return Response({
            'valid': meeting.check_password(provided),
            'is_password_protected': meeting.is_password_protected,
        })

    @action(detail=True, methods=['get', 'post'])
    def transcript(self, request, pk=None):
        """
        GET  /api/meetings/{id}/transcript/  — fetch all entries
        POST /api/meetings/{id}/transcript/  — save a new entry
        """
        meeting = self.get_object()

        if request.method == 'GET':
            transcripts = meeting.transcripts.all()
            serializer = TranscriptSerializer(transcripts, many=True)
            return Response(serializer.data)

        # POST — save a transcript entry from the frontend
        data = request.data
        transcript = Transcript.objects.create(
            meeting=meeting,
            text=data.get('text', ''),
            start_time=data.get('start_time', 0.0),
            end_time=data.get('end_time', 0.0),
            confidence=data.get('confidence', 1.0),
        )
        serializer = TranscriptSerializer(transcript)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='generate-summary')
    def generate_summary(self, request, pk=None):
        """
        POST /api/meetings/{id}/generate-summary/
        Runs AI analysis on all saved transcript entries and persists the result.
        """
        meeting = self.get_object()

        # Collect transcript entries
        entries = [
            {'speaker': t.speaker.username if t.speaker else request.data.get('username', 'Participant'),
             'text': t.text,
             'timestamp': str(t.timestamp)}
            for t in meeting.transcripts.all()
        ]

        # If no saved entries, try inline entries from the request body
        if not entries:
            entries = request.data.get('entries', [])

        result = ai_generate_summary(entries)

        # Persist MeetingSummary (upsert)
        summary_obj, _ = MeetingSummary.objects.update_or_create(
            meeting=meeting,
            defaults={
                'summary_text': result.get('summary', ''),
                'key_points': result.get('key_points', []),
                'participants_summary': {},
            }
        )

        # Persist ActionItems
        for item in result.get('action_items', []):
            ActionItem.objects.create(
                meeting=meeting,
                title=item.get('title', '')[:255],
                description=item.get('description', ''),
            )

        # Persist TechnicalDecisions
        for dec in result.get('technical_decisions', []):
            TechnicalDecision.objects.create(
                meeting=meeting,
                title=dec.get('title', '')[:255],
                description=dec.get('description', ''),
                rationale=dec.get('rationale', ''),
            )

        return Response({
            'summary': result.get('summary', ''),
            'key_points': result.get('key_points', []),
            'action_items': result.get('action_items', []),
            'technical_decisions': result.get('technical_decisions', []),
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def summary(self, request, pk=None):
        """
        Get meeting summary
        GET /api/meetings/{id}/summary/
        """
        meeting = self.get_object()
        try:
            summary = meeting.summary
            serializer = MeetingSummarySerializer(summary)
            return Response(serializer.data)
        except MeetingSummary.DoesNotExist:
            return Response(
                {'message': 'Summary not yet generated'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['get'])
    def action_items(self, request, pk=None):
        """
        Get meeting action items
        GET /api/meetings/{id}/action-items/
        """
        meeting = self.get_object()
        action_items = meeting.action_items.all()
        serializer = ActionItemSerializer(action_items, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def technical_decisions(self, request, pk=None):
        """
        Get meeting technical decisions
        GET /api/meetings/{id}/technical-decisions/
        """
        meeting = self.get_object()
        decisions = meeting.technical_decisions.all()
        serializer = TechnicalDecisionSerializer(decisions, many=True)
        return Response(serializer.data)

    # Phase 2: Collaborative Features Endpoints
    
    @action(detail=True, methods=['get', 'post', 'patch'])
    def code_session(self, request, pk=None):
        """
        Get, create, or update code session
        GET/POST/PATCH /api/meetings/{id}/code-session/
        """
        meeting = self.get_object()
        
        if request.method == 'GET':
            session, created = CodeSession.objects.get_or_create(meeting=meeting)
            serializer = CodeSessionSerializer(session)
            return Response(serializer.data)
        
        elif request.method in ['POST', 'PATCH']:
            session, created = CodeSession.objects.get_or_create(meeting=meeting)
            serializer = CodeSessionSerializer(session, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get', 'post', 'patch'])
    def whiteboard_session(self, request, pk=None):
        """
        Get, create, or update whiteboard session
        GET/POST/PATCH /api/meetings/{id}/whiteboard-session/
        """
        meeting = self.get_object()
        
        if request.method == 'GET':
            session, created = WhiteboardSession.objects.get_or_create(meeting=meeting)
            serializer = WhiteboardSessionSerializer(session)
            return Response(serializer.data)
        
        elif request.method in ['POST', 'PATCH']:
            session, created = WhiteboardSession.objects.get_or_create(meeting=meeting)
            serializer = WhiteboardSessionSerializer(session, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TranscriptViewSet(viewsets.ModelViewSet):
    """ViewSet for Transcript operations"""
    queryset = Transcript.objects.all()
    serializer_class = TranscriptSerializer
    permission_classes = [AllowAny]


class ActionItemViewSet(viewsets.ModelViewSet):
    """ViewSet for ActionItem operations"""
    queryset = ActionItem.objects.all()
    serializer_class = ActionItemSerializer
    permission_classes = [AllowAny]


class TechnicalDecisionViewSet(viewsets.ModelViewSet):
    """ViewSet for TechnicalDecision operations"""
    queryset = TechnicalDecision.objects.all()
    serializer_class = TechnicalDecisionSerializer
    permission_classes = [AllowAny]
