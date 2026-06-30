"""
DRF Serializers for DevMeet models
"""

from rest_framework import serializers
from .models import (
    User, Meeting, MeetingParticipant, Transcript, ActionItem, 
    TechnicalDecision, MeetingSummary, CodeSession, CodeSnapshot,
    WhiteboardSession, WhiteboardSnapshot
)


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model"""
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'avatar', 'bio', 'created_at']
        read_only_fields = ['id', 'created_at']


class MeetingParticipantSerializer(serializers.ModelSerializer):
    """Serializer for MeetingParticipant model"""
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = MeetingParticipant
        fields = ['id', 'user', 'joined_at', 'left_at', 'is_active']
        read_only_fields = ['id', 'joined_at', 'left_at']


class MeetingSerializer(serializers.ModelSerializer):
    """Serializer for Meeting model"""
    host = UserSerializer(read_only=True)
    participants = MeetingParticipantSerializer(many=True, read_only=True)
    participant_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Meeting
        fields = [
            'id', 'title', 'description', 'host', 'status',
            'scheduled_at', 'started_at', 'ended_at',
            'created_at', 'updated_at', 'participants', 'participant_count'
        ]
        read_only_fields = ['id', 'host', 'status', 'started_at', 'ended_at', 'created_at', 'updated_at']

    def get_participant_count(self, obj):
        return obj.participants.filter(is_active=True).count()


class MeetingCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating meetings"""
    class Meta:
        model = Meeting
        fields = ['title', 'description', 'scheduled_at']


class TranscriptSerializer(serializers.ModelSerializer):
    """Serializer for Transcript model"""
    speaker = UserSerializer(read_only=True)
    
    class Meta:
        model = Transcript
        fields = ['id', 'meeting', 'speaker', 'text', 'timestamp', 'start_time', 'end_time', 'confidence']
        read_only_fields = ['id', 'timestamp']


class ActionItemSerializer(serializers.ModelSerializer):
    """Serializer for ActionItem model"""
    assigned_to = UserSerializer(read_only=True)
    
    class Meta:
        model = ActionItem
        fields = [
            'id', 'meeting', 'title', 'description', 'assigned_to',
            'status', 'due_date', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class TechnicalDecisionSerializer(serializers.ModelSerializer):
    """Serializer for TechnicalDecision model"""
    decided_by = UserSerializer(read_only=True)
    
    class Meta:
        model = TechnicalDecision
        fields = [
            'id', 'meeting', 'title', 'description', 'rationale',
            'alternatives_considered', 'decided_by', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class MeetingSummarySerializer(serializers.ModelSerializer):
    """Serializer for MeetingSummary model"""
    class Meta:
        model = MeetingSummary
        fields = [
            'id', 'meeting', 'summary_text', 'key_points',
            'participants_summary', 'generated_at', 'updated_at'
        ]
        read_only_fields = ['id', 'generated_at', 'updated_at']


# Phase 2: Collaborative Features Serializers

class CodeSessionSerializer(serializers.ModelSerializer):
    """Serializer for CodeSession model"""
    class Meta:
        model = CodeSession
        fields = ['id', 'meeting', 'content', 'language', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class CodeSnapshotSerializer(serializers.ModelSerializer):
    """Serializer for CodeSnapshot model"""
    created_by = UserSerializer(read_only=True)
    
    class Meta:
        model = CodeSnapshot
        fields = ['id', 'code_session', 'content', 'created_by', 'created_at']
        read_only_fields = ['id', 'created_at']


class WhiteboardSessionSerializer(serializers.ModelSerializer):
    """Serializer for WhiteboardSession model"""
    class Meta:
        model = WhiteboardSession
        fields = ['id', 'meeting', 'drawing_data', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class WhiteboardSnapshotSerializer(serializers.ModelSerializer):
    """Serializer for WhiteboardSnapshot model"""
    created_by = UserSerializer(read_only=True)
    
    class Meta:
        model = WhiteboardSnapshot
        fields = ['id', 'whiteboard_session', 'drawing_data', 'created_by', 'created_at']
        read_only_fields = ['id', 'created_at']
