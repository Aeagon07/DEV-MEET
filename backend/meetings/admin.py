"""
Admin configuration for meetings app
"""

from django.contrib import admin
from .models import User, Meeting, MeetingParticipant, Transcript, ActionItem, TechnicalDecision, MeetingSummary


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ['username', 'email', 'first_name', 'last_name', 'created_at']
    search_fields = ['username', 'email', 'first_name', 'last_name']
    list_filter = ['created_at']


@admin.register(Meeting)
class MeetingAdmin(admin.ModelAdmin):
    list_display = ['title', 'host', 'status', 'created_at', 'started_at', 'ended_at']
    search_fields = ['title', 'description', 'host__username']
    list_filter = ['status', 'created_at']
    readonly_fields = ['id', 'created_at', 'updated_at']


@admin.register(MeetingParticipant)
class MeetingParticipantAdmin(admin.ModelAdmin):
    list_display = ['meeting', 'user', 'joined_at', 'left_at', 'is_active']
    search_fields = ['meeting__title', 'user__username']
    list_filter = ['is_active', 'joined_at']


@admin.register(Transcript)
class TranscriptAdmin(admin.ModelAdmin):
    list_display = ['meeting', 'speaker', 'timestamp', 'start_time', 'confidence']
    search_fields = ['meeting__title', 'speaker__username', 'text']
    list_filter = ['timestamp']


@admin.register(ActionItem)
class ActionItemAdmin(admin.ModelAdmin):
    list_display = ['title', 'meeting', 'assigned_to', 'status', 'due_date', 'created_at']
    search_fields = ['title', 'description', 'meeting__title']
    list_filter = ['status', 'created_at']


@admin.register(TechnicalDecision)
class TechnicalDecisionAdmin(admin.ModelAdmin):
    list_display = ['title', 'meeting', 'decided_by', 'created_at']
    search_fields = ['title', 'description', 'meeting__title']
    list_filter = ['created_at']


@admin.register(MeetingSummary)
class MeetingSummaryAdmin(admin.ModelAdmin):
    list_display = ['meeting', 'generated_at', 'updated_at']
    search_fields = ['meeting__title', 'summary_text']
    list_filter = ['generated_at']
