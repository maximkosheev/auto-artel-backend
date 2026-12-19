from chat.models import ChatMessage


def unread_messages_count(request):
    count = 0

    if request.user.is_authenticated and request.user.groups.filter(name="manager").exists():
        count = ChatMessage.objects.filter(
            manager__isnull=True,
            viewed=False,
        ).count()

    return {"unread_messages_count": count}
