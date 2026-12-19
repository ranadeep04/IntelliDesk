
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.exceptions import ValidationError

from django.contrib.auth.models import User

from .models import Document, ChatSession, ChatMessage

from .serializers import (
    RegisterSerializer,
    DocumentSerializer,
    ChatSessionSerializer
)

from core.rag import answer_document_question
from core.llm import generate_general_answer


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class DocumentListCreateView(generics.ListCreateAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        return Document.objects.filter(
            user=self.request.user
        ).order_by('-uploaded_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class DocumentDeleteView(generics.DestroyAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Document.objects.filter(
            user=self.request.user
        )


class ChatSessionListCreateView(generics.ListCreateAPIView):
    serializer_class = ChatSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ChatSession.objects.filter(
            user=self.request.user
        ).select_related(
            'document'
        ).prefetch_related(
            'messages'
        )

    def perform_create(self, serializer):
        mode = serializer.validated_data.get(
            'mode',
            'document'
        )

        document = serializer.validated_data.get('document')

        if mode == "document":
            if not document:
                raise ValidationError(
                    "A document is required for Document Mode."
                )

            if document.user != self.request.user:
                raise ValidationError(
                    "Invalid document."
                )

        elif mode == "general":
            if document:
                raise ValidationError(
                    "General AI Mode does not use documents."
                )

        serializer.save(
            user=self.request.user
        )


class ChatSessionDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = ChatSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ChatSession.objects.filter(
            user=self.request.user
        ).select_related(
            'document'
        ).prefetch_related(
            'messages'
        )


class ChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):

        document_id = request.data.get("document_id")
        session_id = request.data.get("session_id")
        question = request.data.get("question", "").strip()
        mode = request.data.get("mode", "document")

        if not question:
            return Response(
                {"error": "Question is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if mode not in ["document", "general"]:
            return Response(
                {"error": "Invalid chat mode."},
                status=status.HTTP_400_BAD_REQUEST
            )

        document = None

        if mode == "document":

            if not document_id:
                return Response(
                    {"error": "Please select a document."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                document = Document.objects.get(
                    id=document_id,
                    user=request.user
                )

            except Document.DoesNotExist:
                return Response(
                    {"error": "Document not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

        elif document_id:
            return Response(
                {
                    "error": (
                        "General AI Mode does not use documents."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            if session_id:

                chat_session = ChatSession.objects.get(
                    id=session_id,
                    user=request.user,
                    mode=mode,
                    document=document
                )

            else:

                chat_session = ChatSession.objects.create(
                    user=request.user,
                    document=document,
                    mode=mode,
                    title=question[:255]
                )

            # Get previous messages before saving the new question.
            history = list(
    chat_session.messages.order_by(
        '-created_at'
    )[:10]
)

            history.reverse()

            # Save the user's question.
            ChatMessage.objects.create(
                session=chat_session,
                role="user",
                content=question
            )

            if mode == "document":

                result = answer_document_question(
                    user=request.user,
                    document_id=document.id,
                    question=question
                )

                answer = result["answer"]
                sources = result.get("sources", [])

            else:

                answer = generate_general_answer(
                    question=question,
                    history=history
                )

                sources = []

            # Save the assistant's answer.
            ChatMessage.objects.create(
                session=chat_session,
                role="assistant",
                content=answer
            )

            chat_session.save()

            return Response(
                {
                    "session_id": chat_session.id,
                    "mode": mode,
                    "answer": answer,
                    "sources": sources
                },
                status=status.HTTP_200_OK
            )

        except ChatSession.DoesNotExist:
            return Response(
                {"error": "Chat session not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception as error:
            return Response(
                {
                    "error": (
                        f"Failed to generate answer: {str(error)}"
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
