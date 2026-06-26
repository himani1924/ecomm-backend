const eventBus = require("../../shared/events/eventBus");
const EVENTS = require("../../shared/events/eventTypes");
const productRepository = require("../products/product.repository");
const orderRepository = require("./order.repository");
const {
  isValidStatus,
  parsePagination,
  parseOrderFilters,
  mapOrder,
} = require("./orders.utils");

function validateOrderItems(items) {
  const errors = [];

  if (!Array.isArray(items) || items.length === 0) {
    errors.push("items must be a non-empty array");
    return errors;
  }

  const productIds = new Set();

  for (const item of items) {
    const productId = Number.parseInt(item.productId, 10);
    const quantity = Number.parseInt(item.quantity, 10);

    if (Number.isNaN(productId) || productId <= 0) {
      errors.push("each item must have a valid productId");
    }

    if (Number.isNaN(quantity) || quantity <= 0) {
      errors.push("each item must have a positive quantity");
    }

    if (!Number.isNaN(productId) && productIds.has(productId)) {
      errors.push("duplicate productId in items");
    }

    if (!Number.isNaN(productId)) {
      productIds.add(productId);
    }
  }

  return errors;
}

async function createOrder(userId, body) {
  const errors = validateOrderItems(body.items);
  if (errors.length > 0) {
    const error = new Error(errors.join("; "));
    error.status = 400;
    throw error;
  }

  const productIds = body.items.map((item) => Number.parseInt(item.productId, 10));
  const products = await productRepository.findByIds(productIds);

  if (products.length !== productIds.length) {
    const error = new Error("One or more products not found");
    error.status = 404;
    throw error;
  }

  const productMap = new Map(products.map((product) => [product.id, product]));

  const lineItems = body.items.map((item) => {
    const product = productMap.get(Number.parseInt(item.productId, 10));
    return {
      productId: product.id,
      productName: product.name,
      quantity: Number.parseInt(item.quantity, 10),
      unitPrice: Number(product.price),
    };
  });

  const total = lineItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const { order, items } = await orderRepository.createOrderWithItems({
    userId,
    lineItems,
    total,
  });

  eventBus.emit(EVENTS.ORDER_CREATED, { orderId: order.id });

  return mapOrder(order, items);
}

async function getMyOrders(userId, query) {
  const { page, limit } = parsePagination(query);
  const { items, total } = await orderRepository.findByUserId(userId, {
    page,
    limit,
  });

  return {
    items: items.map((order) => mapOrder(order, [], { summary: true })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 0,
  };
}

async function getOrderById(orderId, requester) {
  const result = await orderRepository.findById(orderId);

  if (!result) {
    return null;
  }

  const isOwner = result.order.userId === requester.id;
  const isAdmin = requester.role === "ADMIN";

  if (!isOwner && !isAdmin) {
    return null;
  }

  return mapOrder(result.order, result.items);
}

async function listOrdersAdmin(query) {
  const filters = parseOrderFilters(query);
  const { items, total } = await orderRepository.findAll(filters);

  return {
    items: items.map((order) => mapOrder(order, [], { summary: true })),
    page: filters.page,
    limit: filters.limit,
    total,
    totalPages: Math.ceil(total / filters.limit) || 0,
  };
}

async function updateOrderStatus(orderId, body) {
  const { status } = body;

  if (!status || !isValidStatus(status)) {
    const error = new Error("Valid status is required");
    error.status = 400;
    throw error;
  }

  const result = await orderRepository.updateStatus(orderId, status);

  if (!result) {
    return null;
  }

  eventBus.emit(EVENTS.ORDER_UPDATED, { orderId: result.order.id });

  return mapOrder(result.order, result.items);
}

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  listOrdersAdmin,
  updateOrderStatus,
};
