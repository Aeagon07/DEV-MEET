"""
URL routing for meetings app
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MeetingViewSet, TranscriptViewSet, ActionItemViewSet, TechnicalDecisionViewSet

router = DefaultRouter()
router.register(r'meetings', MeetingViewSet, basename='meeting')
router.register(r'transcripts', TranscriptViewSet, basename='transcript')
router.register(r'action-items', ActionItemViewSet, basename='actionitem')
router.register(r'technical-decisions', TechnicalDecisionViewSet, basename='technicaldecision')

urlpatterns = [
    path('', include(router.urls)),
]
