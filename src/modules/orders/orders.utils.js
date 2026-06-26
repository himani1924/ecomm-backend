const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

function isValidStatus(status) {
  return ORDER_STATUSES.includes(status);
}

function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );
  return { page, limit };
}

function parseOrderFilters(query) {
  const { page, limit } = parsePagination(query);
  const status =
    typeof query.status === "string" && isValidStatus(query.status)
      ? query.status
      : null;
  const dateFrom =
    typeof query.dateFrom === "string" && query.dateFrom.trim()
      ? query.dateFrom.trim()
      : null;
  const dateTo =
    typeof query.dateTo === "string" && query.dateTo.trim()
      ? query.dateTo.trim()
      : null;

  return { page, limit, status, dateFrom, dateTo };
}

function mapOrderItem(row) {
  return {
    id: row.id,
    productId: row.productId,
    productName: row.productName,
    quantity: row.quantity,
    unitPrice: Number(row.unitPrice),
  };
}

function mapOrder(row, items = [], { summary = false } = {}) {
  const order = {
    id: row.id,
    userId: row.userId,
    status: row.status,
    total: Number(row.total),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };

  if (summary) {
    order.itemCount = row.itemCount ?? items.length;
    return order;
  }

  order.items = items.map(mapOrderItem);
  return order;
}

module.exports = {
  ORDER_STATUSES,
  isValidStatus,
  parsePagination,
  parseOrderFilters,
  mapOrder,
  mapOrderItem,
};
