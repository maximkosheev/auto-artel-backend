{% load static %}

const ACTION_ICON_URL   = "{% static 'images/shopping_cart.svg' %}";
const CRUD_URL          = "{% url 'orders:order_items_crud' order.id %}";

const fullSearchResultRowFormatter = function fullSearchResultAddToOrderRowFormatter(tr, item) {
  const total_count = parseInt(item.total_count) || 0;
  const multiplicity = parseInt(item.multiplicity) || 1;
  const multiplicityBadge = multiplicity > 1 ? `
          <span class="badge rounded-pill bg-primary lh-1" style="font-size:.65rem" title="Кратность">÷${multiplicity}</span>` : "";
  const addCell = `
    <td class="text-center align-middle" data-add-cell>
      <div class="d-flex align-items-center gap-1 justify-content-center">
        <div class="d-flex flex-column align-items-end gap-1">
          ${multiplicityBadge}
          <input type="number" class="form-control form-control-sm qty-input"
                 min="${multiplicity}" max="${total_count}" value="${multiplicity}" step="${multiplicity}" style="width:4rem">
        </div>
        <button
          class="btn btn-sm btn-primary add-to-order-btn"
          title="Добавить в заказ"
          data-item='${escAttr(JSON.stringify(item))}'
        >
          <img src="${ACTION_ICON_URL}" width="18" height="18" alt="Добавить в заказ">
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
    ${addCell}
  `;

  const cell = tr.querySelector("[data-add-cell]");
  tr.querySelector(".add-to-order-btn").addEventListener("click", (e) => {
    const qty = Math.max(1, parseInt(cell.querySelector(".qty-input").value) || 1);
    const itemData = JSON.parse(e.currentTarget.dataset.item);
    handleAddToOrder(itemData, qty, cell);
  });
  tr.querySelector(".qty-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const qty = Math.max(1, parseInt(e.currentTarget.value) || 1);
      handleAddToOrder(item, qty, cell);
    }
  });
  return tr;
};

function renderAddCell(cell, item) {
  const total_count = parseInt(item.total_count) || 0;
  const multiplicity = parseInt(item.multiplicity) || 1
  const multiplicityBadge = multiplicity > 1 ? `
      <span class="badge rounded-pill bg-primary lh-1" style="font-size:.65rem" title="Кратность">÷${multiplicity}</span>` : "";
  cell.innerHTML = `
    <div class="d-flex align-items-center gap-1 justify-content-center">
      <div class="d-flex flex-column align-items-end gap-1">
        ${multiplicityBadge}
        <input type="number" class="form-control form-control-sm qty-input"
               min="${multiplicity}" max="${total_count}" value="${multiplicity}" step="${multiplicity}" style="width:4rem">
      </div>
      <button
        class="btn btn-sm btn-primary add-to-order-btn"
        title="Добавить в заказ"
        data-item='${escAttr(JSON.stringify(item))}'
      >
        <img src="${ACTION_ICON_URL}" width="18" height="18" alt="Добавить в заказ">
      </button>
    </div>
  `;
  cell.querySelector(".add-to-order-btn").addEventListener("click", (e) => {
    const qty = Math.max(1, parseInt(cell.querySelector(".qty-input").value) || 1);
    const itemData = JSON.parse(e.currentTarget.dataset.item);
    handleAddToOrder(itemData, qty, cell);
  });
  cell.querySelector(".qty-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const qty = Math.max(1, parseInt(e.currentTarget.value) || 1);
      handleAddToOrder(item, qty, cell);
    }
  });
}

async function handleAddToOrder(item, count, cell) {
  const originalHTML = cell.innerHTML;
  cell.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';

  try {
    const resp = await fetch(CRUD_URL, {
      method: "POST",
      headers: {"Content-Type": "application/json", "X-CSRFToken": CSRF_TOKEN},
      body: JSON.stringify({...item, count}),
    });

    const data = await resp.json();

    if (!resp.ok) {
      alert(data.error || "Не удалось добавить позицию.");
      renderAddCell(cell, item);
      return;
    }

    cell.innerHTML = `<span class="text-success fw-semibold"><i class="bi bi-check-lg"></i> ${count}&nbsp;шт.</span>`;
    setTimeout(() => renderAddCell(cell, item), 1500);
  } catch (err) {
    alert("Сетевая ошибка.");
    renderAddCell(cell, item);
  }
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
