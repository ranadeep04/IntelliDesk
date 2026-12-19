
from rest_framework import serializers
from django.contrib.auth.models import User

from .models import Document, ChatSession, ChatMessage


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password']

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ['id', 'title', 'file', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at']

    def validate_file(self, value):
        if not value.name.lower().endswith('.pdf'):
            raise serializers.ValidationError(
                "Only PDF files are allowed."
            )

        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError(
                "File size must be under 10 MB."
            )

        return value


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = [
            'id',
            'role',
            'content',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'role',
            'content',
            'created_at'
        ]


class ChatSessionSerializer(serializers.ModelSerializer):
    messages = ChatMessageSerializer(
        many=True,
        read_only=True
    )

    document_title = serializers.SerializerMethodField()

    class Meta:
        model = ChatSession

        fields = [
            'id',
            'document',
            'document_title',
            'mode',
            'title',
            'created_at',
            'updated_at',
            'messages'
        ]

        read_only_fields = [
            'id',
            'document_title',
            'created_at',
            'updated_at',
            'messages'
        ]

        extra_kwargs = {
            'document': {
                'required': False,
                'allow_null': True
            }
        }

    def get_document_title(self, obj):
        if obj.document:
            return obj.document.title

        return None

    def validate(self, data):
        mode = data.get('mode', 'document')
        document = data.get('document')

        if mode == 'document' and not document:
            raise serializers.ValidationError(
                "A document is required for Document Mode."
            )

        if mode == 'general' and document:
            raise serializers.ValidationError(
                "General AI Mode does not use documents."
            )

        return data
