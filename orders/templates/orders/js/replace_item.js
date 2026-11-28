{% load static %}

const CRUD_URL         = "{% url 'orders:order_items_crud' order.id %}";
const ORDER_DETAIL_URL = "{% url 'orders:detail' order.id %}";
const ACTION_ICON_URL  = "{% static 'images/update.svg' %}";
let pending_replacement = null;

fullSearchResultRowFormatter = function fullSearchResultReplaceItemRowFormatter(tr, item) {
  const total_count = parseInt(item.total_count) || 0;
  const multiplicity = parseInt(item.multiplicity) || 1;
  const multiplicityBadge = multiplicity > 1 ? `
          <span class="badge rounded-pill bg-primary lh-1" style="font-size:.65rem" title="Кратность">÷${multiplicity}</span>` : "";
  const actionCell = `
    <td class="text-center align-middle" data-replace-cell>
      <div class="d-flex align-items-center gap-1 justify-content-center">
        <div class="d-flex flex-column align-items-end gap-1">
          ${multiplicityBadge}
          <input type="number" class="form-control form-control-sm qty-input"
                 min="${multiplicity}" max="${total_count}" value="${multiplicity}" step="${multiplicity}" style="width:4rem">
        </div>
        <button
          class="btn btn-sm replace-item-btn"
          title="Заменить этой"
          data-item='${escAttr(JSON.stringify(item))}'
        >
          <img src="${ACTION_ICON_URL}" width="18" height="18" alt="Заменить">
        </button>
      </div>
    </td>`;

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
    ${actionCell}
  `;

  const cell = tr.querySelector("[data-replace-cell]");
  tr.querySelector(".replace-item-btn").addEventListener("click", (e) => {
    const item = JSON.parse(e.currentTarget.dataset.item);
    const count = Math.max(1, parseInt(cell.querySelector(".qty-input").value) || 1);
    pending_replacement = {item, count};
    confirmReplaceArticleNumber();
  });
  tr.querySelector(".qty-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const count = Math.max(1, parseInt(e.currentTarget.value) || 1);
      pending_replacement = {item, count};
      confirmReplaceArticleNumber();
    }
  });
  return tr;
};

function lowerCase(string) {
  if (string === null || string === undefined)
    return null;
  else
    return string.toLowerCase();
}

function confirmReplaceArticleNumber() {
  if (pending_replacement === null) {
    return;
  }
  const {item, count} = pending_replacement;
  if (lowerCase(item.article_number) !== lowerCase(ORIGIN_ARTICLE_NUMBER)) {
    confirmReplaceArticleNumberModal.show()
  } else {
    confirmReplaceCount();
  }
}

function confirmReplaceCount() {
  if (pending_replacement === null) {
    return;
  }
  const {item, count} = pending_replacement;
  if (count != ORIGIN_ITEM_COUNT) {
    confirmReplaceCountModal.show();
  } else {
    confirmReplaceItem();
  }
}

function confirmReplaceItem() {
  if (pending_replacement === null) {
    return;
  }
  confirmReplaceItemModal.show();
}

function appendGroupHeader(tbody, label) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td colspan="8" class="fw-semibold text-secondary small px-3 py-2"
        style="background:#f8f9fa; border-top: 2px solid #dee2e6; letter-spacing:.03em;">
      ${label}
    </td>`;
  tbody.appendChild(tr);
}

const confirmReplaceArticleNumberModalEl = document.getElementById('confirmReplaceArticleNumberModal');
const confirmReplaceArticleNumberModal = new bootstrap.Modal(confirmReplaceArticleNumberModalEl);
const confirmReplaceArticleNumberBtn = document.getElementById('confirmReplaceArticleNumberBtn');
confirmReplaceArticleNumberBtn.addEventListener('click', (e) => {
  confirmReplaceArticleNumberModal.hide();
  confirmReplaceCount();
});

const confirmReplaceCountModalEl = document.getElementById('confirmReplaceCountModal');
const confirmReplaceCountModal = new bootstrap.Modal(confirmReplaceCountModalEl);
const confirmReplaceCountBtn = document.getElementById('confirmReplaceCountBtn');
confirmReplaceCountBtn.addEventListener('click', (e) => {
  confirmReplaceCountModal.hide();
  confirmReplaceItem();
});

/* ── Bulk delete selected items ── */
const confirmReplaceItemModalEl = document.getElementById('confirmReplaceItemsModal');
const confirmReplaceItemModal = new bootstrap.Modal(confirmReplaceItemModalEl);
const confirmReplaceItemBtn = document.getElementById('confirmReplaceItemBtn');
const confirmReplaceItemBtnText = confirmReplaceItemBtn.querySelector('.confirm-replace-text');
const confirmReplaceItemSpinner = confirmReplaceItemBtn.querySelector('.confirm-replace-spinner');

confirmReplaceItemBtn.addEventListener('click', async (e) => {
  if (pending_replacement === null) {
    confirmReplaceItemModal.hide();
    return;
  }

  confirmReplaceItemBtn.disabled = true;
  confirmReplaceItemBtnText.classList.add('d-none');
  confirmReplaceItemSpinner.classList.remove('d-none');

  try {
    const {item, count} = pending_replacement;
    const payload = {
      ...item,
      count,
      item_id: ORIGIN_ORDER_ITEM_ID
    }
    const resp = await fetch(CRUD_URL, {
      method: "PUT",
      headers: {"Content-Type": "application/json", "X-CSRFToken": CSRF_TOKEN},
      body: JSON.stringify(payload),
    });

    const data = await resp.json();

    if (!resp.ok) {
      alert(data.error || "Не удалось обновить позицию.");
      return;
    }
    confirmReplaceItemModal.hide();
    window.location.assign(ORDER_DETAIL_URL);
  } catch (err) {
    alert("Сетевая ошибка.");
  }
});
