from orders.models import Order


def new_orders_count(request):
    count = 0
    if request.user.is_authenticated and request.user.groups.filter(name="manager").exists():
        count = Order.objects.filter(
            status=Order.Statuses.NEW,
            client_status=Order.ClientStatuses.NOT_ASSIGNED
        ).count()
    return {"new_orders_count": count}
