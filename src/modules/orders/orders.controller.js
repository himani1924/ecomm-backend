const ordersService = require("./orders.service");
const { success, failure } = require("../../shared/apiResponse");

function parseOrderId(param) {
  const orderId = Number.parseInt(param, 10);
  return Number.isNaN(orderId) ? null : orderId;
}

async function create(req, res, next) {
  try {
    const order = await ordersService.createOrder(req.user.id, req.body);
    return success(res, order, 201);
  } catch (err) {
    if (err.status) {
      return failure(res, err.message, err.status);
    }
    return next(err);
  }
}

async function listMine(req, res, next) {
  try {
    const data = await ordersService.getMyOrders(req.user.id, req.query);
    return success(res, data);
  } catch (err) {
    return next(err);
  }
}

async function listAll(req, res, next) {
  try {
    const data = await ordersService.listOrdersAdmin(req.query);
    return success(res, data);
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const orderId = parseOrderId(req.params.orderId);

    if (!orderId) {
      return failure(res, "Invalid order id", 400);
    }

    const order = await ordersService.getOrderById(orderId, req.user);

    if (!order) {
      return failure(res, "Order not found", 404);
    }

    return success(res, order);
  } catch (err) {
    return next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const orderId = parseOrderId(req.params.orderId);

    if (!orderId) {
      return failure(res, "Invalid order id", 400);
    }

    const order = await ordersService.updateOrderStatus(orderId, req.body);

    if (!order) {
      return failure(res, "Order not found", 404);
    }

    return success(res, order);
  } catch (err) {
    if (err.status) {
      return failure(res, err.message, err.status);
    }
    return next(err);
  }
}

module.exports = { create, listMine, listAll, getById, updateStatus };
