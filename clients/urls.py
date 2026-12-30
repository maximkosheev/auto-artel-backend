from django.urls import path
from .views import ClientsListView, ClientDetailsView, VehicleCommentUpdateView

app_name = 'clients'

urlpatterns = [
    path('', ClientsListView.as_view(), name='list'),
    path('<int:client_pk>/vehicles/<int:vehicle_pk>/comment/',
         VehicleCommentUpdateView.as_view(), name='vehicle_comment'),
    path('<int:pk>/', ClientDetailsView.as_view(), name='details')
]
