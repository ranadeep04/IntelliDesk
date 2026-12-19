
from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    RegisterView,
    DocumentListCreateView,
    DocumentDeleteView,
    ChatView,
    ChatSessionListCreateView,
    ChatSessionDetailView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', TokenObtainPairView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    path('documents/', DocumentListCreateView.as_view(), name='documents'),
    path('documents/<int:pk>/', DocumentDeleteView.as_view(), name='delete_document'),

    path('chat/', ChatView.as_view(), name='chat'),

    path('chats/', ChatSessionListCreateView.as_view(), name='chat_sessions'),
    path('chats/<int:pk>/', ChatSessionDetailView.as_view(), name='chat_session_detail'),
]
