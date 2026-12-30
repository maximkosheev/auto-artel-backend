import base64
import binascii
import secrets
import string
from datetime import datetime, UTC

import magic
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.conf import settings
from rest_framework import serializers
from rest_framework.fields import empty

from chat.models import ChatMessage
from orders.models import Client


MAX_MEDIA_FILES = 10
MAX_FILE_BYTES = 2 * 1024 * 1024
ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png"
}


class MessageFromClientSerializer(serializers.Serializer):
    # идентификатор сообщения из telegram.
    message_telegram_id = serializers.IntegerField(required=True, min_value=1)
    reply_to_message_telegram_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    text = serializers.CharField()
    media = serializers.ListField(required=False, allow_null=True, allow_empty=True, max_length=10)


def generate_random_filename(length: int) -> str:
    """Generate a random filename-safe string."""
    if length <= 0:
        raise ValueError("Length must be greater than zero")

    allowed_chars = string.ascii_letters + string.digits + "-_"
    return ''.join(secrets.choice(allowed_chars) for _ in range(length))


class CreateChatMessageSerializer(serializers.Serializer):
    client_id = serializers.IntegerField()
    message = MessageFromClientSerializer()

    def __init__(self, instance, data=empty, **kwargs):
        super().__init__(instance, data, **kwargs)
        self.client = None
        self.reply_to = None

    def validate(self, attrs):
        # Throw Client.DoesNotExists if client not found
        self.client = Client.objects.get(pk=attrs['client_id'])
        message_data = attrs['message']
        if message_data.get('reply_to_message_telegram_id'):
            try:
                self.reply_to = ChatMessage.objects.get(telegram_id=message_data.get('reply_to_message_telegram_id'))
            except ChatMessage.DoesNotExist:
                self.reply_to = None
        return attrs

    def create(self, validated_data):
        message_data = validated_data['message']
        saved_names = []

        try:
            if message_data['media'] is not None and len(message_data['media']) > 0:
                encoded_files = message_data.pop('media', [])

                for index, encoded in enumerate(encoded_files):
                    content, extension = self._decode_media(encoded, index)
                    name = f"{settings.CHAT_MEDIA_ROOT}/{generate_random_filename(16)}{extension}"
                    saved_names.append(
                        default_storage.save(name, ContentFile(content))
                    )
                    message_data['media'] = saved_names

            return ChatMessage.objects.create(
                telegram_id=message_data['message_telegram_id'],
                reply_to=self.reply_to,
                client=self.client,
                text=message_data['text'],
                media=message_data['media']
            )
        except Exception as ex:
            for name in saved_names:
                default_storage.delete(name)
            raise

    def _decode_media(self, encoded: str, index: int) -> tuple[bytes, str]:
        if len(encoded) > ((MAX_FILE_BYTES + 2) // 3) * 4:
            raise serializers.ValidationError(
                {f"media[{index}]": "File exceeds the size limit."}
            )

        try:
            content = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError):
            raise serializers.ValidationError(
                {f"media[{index}]": "Invalid base64 data."}
            )

        if not content or len(content) > MAX_FILE_BYTES:
            raise serializers.ValidationError(
                {f"media[{index}]": "Empty file or file exceeds the size limit."}
            )

        extension = self._detect_extension(content)
        return content, extension

    def _detect_extension(self, content: bytes) -> str:
        mime_type = magic.from_buffer(content, mime=True)

        try:
            return ALLOWED_MIME_TYPES[mime_type]
        except KeyError:
            raise serializers.ValidationError(
                f"Unsupported file type: {mime_type}"
            )


class PatchChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ['telegram_id', 'text']
        read_only_fields = ['edited']

    def update(self, instance, validated_data):
        request = self.context.get("request")
        if (
            request
            and request.method == 'PATCH'
            and 'text' in self.initial_data
        ):
            instance.edited = datetime.now(UTC)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()
        return instance
