"""
Database models for DevMeet AI platform
"""

from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
import uuid
import hashlib


class User(AbstractUser):
    """Extended user model with additional fields"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    bio = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Fix related_name clashes
    groups = models.ManyToManyField(
        'auth.Group',
        verbose_name='groups',
        blank=True,
        related_name='custom_user_set',
        related_query_name='custom_user',
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        verbose_name='user permissions',
        blank=True,
        related_name='custom_user_set',
        related_query_name='custom_user',
    )

    def __str__(self):
        return self.username


class Meeting(models.Model):
    """Meeting room model"""
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('active', 'Active'),
        ('ended', 'Ended'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    host = models.ForeignKey(User, on_delete=models.CASCADE, related_name='hosted_meetings')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    scheduled_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    # Password protection
    password_hash = models.CharField(max_length=64, blank=True, default='',
                                     help_text='SHA-256 hash of the meeting password. Empty = no password.')
    is_password_protected = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.host.username}"

    def start(self):
        """Start the meeting"""
        self.status = 'active'
        self.started_at = timezone.now()
        self.save()

    def end(self):
        """End the meeting"""
        self.status = 'ended'
        self.ended_at = timezone.now()
        self.save()

    def set_password(self, raw_password: str):
        """Hash and store a password."""
        self.password_hash = hashlib.sha256(raw_password.encode()).hexdigest()
        self.is_password_protected = True
        self.save()

    def check_password(self, raw_password: str) -> bool:
        """Return True if raw_password matches the stored hash."""
        if not self.is_password_protected:
            return True
        return self.password_hash == hashlib.sha256(raw_password.encode()).hexdigest()


class MeetingParticipant(models.Model):
    """Many-to-many relationship between meetings and users"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='participants')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='meeting_participations')
    joined_at = models.DateTimeField(auto_now_add=True)
    left_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ['meeting', 'user']
        ordering = ['joined_at']

    def __str__(self):
        return f"{self.user.username} in {self.meeting.title}"

    def leave(self):
        """Mark participant as left"""
        self.is_active = False
        self.left_at = timezone.now()
        self.save()


class Transcript(models.Model):
    """Meeting transcript model (for Phase 3)"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='transcripts')
    speaker = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    text = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    start_time = models.FloatField(help_text="Start time in seconds from meeting start")
    end_time = models.FloatField(help_text="End time in seconds from meeting start")
    confidence = models.FloatField(default=0.0, help_text="Transcription confidence score")

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        speaker_name = self.speaker.username if self.speaker else "Unknown"
        return f"{speaker_name} at {self.timestamp}"


class ActionItem(models.Model):
    """Extracted action items from meetings (for Phase 3)"""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='action_items')
    title = models.CharField(max_length=255)
    description = models.TextField()
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_action_items')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    due_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    extracted_from_transcript = models.ForeignKey(Transcript, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class TechnicalDecision(models.Model):
    """Tracked technical decisions from meetings (for Phase 3)"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='technical_decisions')
    title = models.CharField(max_length=255)
    description = models.TextField()
    rationale = models.TextField(blank=True)
    alternatives_considered = models.TextField(blank=True)
    decided_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    extracted_from_transcript = models.ForeignKey(Transcript, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class MeetingSummary(models.Model):
    """AI-generated meeting summaries (for Phase 3)"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.OneToOneField(Meeting, on_delete=models.CASCADE, related_name='summary')
    summary_text = models.TextField()
    key_points = models.JSONField(default=list, help_text="List of key discussion points")
    participants_summary = models.JSONField(default=dict, help_text="Summary of each participant's contributions")
    generated_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Meeting summaries"

    def __str__(self):
        return f"Summary for {self.meeting.title}"


# Phase 2: Collaborative Features Models

class CodeSession(models.Model):
    """Collaborative code editor session"""
    LANGUAGE_CHOICES = [
        ('javascript', 'JavaScript'),
        ('typescript', 'TypeScript'),
        ('python', 'Python'),
        ('java', 'Java'),
        ('cpp', 'C++'),
        ('go', 'Go'),
        ('rust', 'Rust'),
        ('html', 'HTML'),
        ('css', 'CSS'),
        ('json', 'JSON'),
        ('markdown', 'Markdown'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.OneToOneField(Meeting, on_delete=models.CASCADE, related_name='code_session')
    content = models.TextField(blank=True, default='// Start coding together...')
    language = models.CharField(max_length=20, choices=LANGUAGE_CHOICES, default='javascript')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Code session for {self.meeting.title}"


class CodeSnapshot(models.Model):
    """Periodic snapshots of code editor state"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code_session = models.ForeignKey(CodeSession, on_delete=models.CASCADE, related_name='snapshots')
    content = models.TextField()
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Snapshot at {self.created_at}"


class WhiteboardSession(models.Model):
    """Collaborative whiteboard session"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.OneToOneField(Meeting, on_delete=models.CASCADE, related_name='whiteboard_session')
    drawing_data = models.JSONField(default=list, help_text="Array of drawing operations")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Whiteboard for {self.meeting.title}"


class WhiteboardSnapshot(models.Model):
    """Periodic snapshots of whiteboard state"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    whiteboard_session = models.ForeignKey(WhiteboardSession, on_delete=models.CASCADE, related_name='snapshots')
    drawing_data = models.JSONField(default=list)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Whiteboard snapshot at {self.created_at}"
