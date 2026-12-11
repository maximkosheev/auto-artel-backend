from django.urls import path

from .views import (OrderListView,
                    OrderChildrenView,
                    OrderDetailView,
                    OrderItemSearch,
                    OrderItemsCrud,
                    OrderItemReplace,
                    OrderItemUpdateCount,
                    AssortmentSearchResult,
                    ItemsFullSearchResult,
                    PartsSearchView,
                    OrderItemBulkAgreement,
                    OrderItemsAgreementConfirmView,
                    OrderClientApproveView,
                    OrderInvoiceView,
                    OrderCreateView,
                    OrderNextStatus,
                    OrderCreateAdditionalView,
                    IncomeView)

app_name = 'orders'

urlpatterns = [
    path('', OrderListView.as_view(), name='list'),
    path('client-approve/', OrderClientApproveView.as_view(), name='client_approve'),
    path('<int:pk>/children/', OrderChildrenView.as_view(), name='children'),
    path('<int:pk>/', OrderDetailView.as_view(), name='detail'),
    path('<int:pk>/items/search/', OrderItemSearch.as_view(), name='items_search'),
    path('<int:pk>/items/<int:item_id>/replace/', OrderItemReplace.as_view(), name='replace_order_item'),

    path('<int:pk>/items/', OrderItemsCrud.as_view(), name='order_items_crud'),

    path('<int:pk>/items/<int:item_pk>/update-count/', OrderItemUpdateCount.as_view(), name='update_order_item_count'),

    path('<int:pk>/items/agreement/', OrderItemBulkAgreement.as_view(), name='agreement_order_items'),
    path('<int:pk>/items/agreement/confirm/', OrderItemsAgreementConfirmView.as_view(), name='agreement_confirm'),

    path('<int:pk>/invoice/', OrderInvoiceView.as_view(), name='invoice'),
    path('<int:pk>/create-additional/', OrderCreateAdditionalView.as_view(), name="create_additional"),
    path('<int:pk>/create/', OrderCreateView.as_view(), name="create"),
    path('<int:pk>/next-status/', OrderNextStatus.as_view(), name='next-status'),
    path('parts/search/', PartsSearchView.as_view(), name='parts_search'),
    path('items-search/results/', AssortmentSearchResult.as_view(), name='assortment_search_results'),
    path('items-search/full-results/', ItemsFullSearchResult.as_view(), name='items_full_search_results'),

    path('income/', IncomeView.as_view(), name='income')
]
