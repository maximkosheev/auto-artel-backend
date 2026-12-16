{% load static %}

fullSearchResultRowFormatter = function fullSearchResultDefaultRowFormatter(tr, item) {
  const total_count = parseInt(item.total_count) || 0;
  const multiplicity = parseInt(item.multiplicity) || 1;

  tr.innerHTML = `
    <td><code>${escHtml(item.article_number)}</code></td>
    <td>${escHtml(item.manufacture)}</td>
    <td>${escHtml(item.name)}</td>
    <td class="text-end text-nowrap">${formatPrice(item.purchase_price)}</td>
    <td>${formatPrice(item.price)}</td>
    <td class="text-center">
      <span class="badge ${total_count > 5 ? 'bg-success' : total_count > 0 ? 'bg-warning text-dark' : 'bg-danger'}">
        ${total_count}
      </span>
    </td>
    <td>${escHtml(item.delivery_time)}</td>
    <td><small>${escHtml(item.warehouse_location)}</small></td>
  `;
  return tr;
};

function appendGroupHeader(tbody, label) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td colspan="7" class="fw-semibold text-secondary small px-3 py-2"
        style="background:#f8f9fa; border-top: 2px solid #dee2e6; letter-spacing:.03em;">
      ${label}
    </td>`;
  tbody.appendChild(tr);
}
