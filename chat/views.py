from django.conf import settings
from django.db.models import Count, Q, Max
from django.shortcuts import render
from django.utils.timezone import localtime
from django.views import generic

from auto_artel.mixins import ManagerMixin
from chat.models import ChatMessage
from orders.models import Client, Order


class ChatListView(ManagerMixin, generic.TemplateView):
    template_name = "chat/clients.html"

    def get(self, request, *args, **kwargs):
        client_name = request.GET.get('search')
        where = Q(name__icontains=client_name) if client_name is not None else Q()

        clients = (Client.objects.annotate(
            unread_count=Count(
                'chatmessage',
                filter=Q(chatmessage__manager_id__isnull=True, chatmessage__viewed=False)),
            last_message_time=Max('chatmessage__created'))
                   .filter(where)
                   .order_by('-unread_count', '-last_message_time'))
        return render(request, self.template_name, {
            'clients': clients
        })


class ChatWithClient(ManagerMixin, generic.TemplateView):
    template_name = 'chat/chat_with_client.html'

    def get_context_data(self, **kwargs):
        client = Client.objects.get(pk=kwargs.get('client_id'))
        clients = (Client.objects.annotate(
            unread_count=Count(
                'chatmessage',
                filter=Q(chatmessage__manager_id__isnull=True, chatmessage__viewed=False)),
            last_message_time=Max('chatmessage__created'))
                   .order_by('-unread_count', '-last_message_time'))
        messages = (ChatMessage.objects
                    .filter(client=client)
                    .select_related('reply_to')
                    .order_by('created'))
        messages_data = [
            {
                'id': message.id,
                'is_manager': message.manager_id is not None,
                'reply_to': {
                    'id': message.reply_to_id,
                    'text': message.reply_to.text,
                } if message.reply_to_id else None,
                'text': message.text,
                'media': message.media or [],
                'created': localtime(message.created).strftime('%d.%m.%Y %H:%M'),
                'edited': localtime(message.edited).strftime('%d.%m.%Y %H:%M') if message.edited else '',
                'deleted': localtime(message.deleted).strftime('%d.%m.%Y %H:%M') if message.deleted else '',
            }
            for message in messages
        ]
        return {
            'clients': clients,
            'selected_client': client,
            'messages_data': messages_data,
            'media_url': settings.MEDIA_URL,
            'vehicles': client.vehicle_list.all(),
            'recent_orders': Order.objects.filter(client=client).order_by('-created', '-pk')[:5],
        }
