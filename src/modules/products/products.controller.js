const productsService = require("./products.service");
const { success, failure } = require("../../shared/apiResponse");

async function list(req, res, next) {
  try {
    const data = await productsService.listProducts(req.query);
    return success(res, data);
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const productId = Number.parseInt(req.params.productId, 10);

    if (Number.isNaN(productId)) {
      return failure(res, "Invalid product id", 400);
    }

    const product = await productsService.getProductById(productId);

    if (!product) {
      return failure(res, "Product not found", 404);
    }

    return success(res, product);
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const product = await productsService.createProduct(req.body);
    return success(res, product, 201);
  } catch (err) {
    if (err.status === 400) {
      return failure(res, err.message, 400);
    }
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const productId = Number.parseInt(req.params.productId, 10);

    if (Number.isNaN(productId)) {
      return failure(res, "Invalid product id", 400);
    }

    const product = await productsService.updateProduct(productId, req.body);

    if (!product) {
      return failure(res, "Product not found", 404);
    }

    return success(res, product);
  } catch (err) {
    if (err.status === 400) {
      return failure(res, err.message, 400);
    }
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const productId = Number.parseInt(req.params.productId, 10);

    if (Number.isNaN(productId)) {
      return failure(res, "Invalid product id", 400);
    }

    const deleted = await productsService.deleteProduct(productId);

    if (!deleted) {
      return failure(res, "Product not found", 404);
    }

    return success(res, deleted);
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, getById, create, update, remove };
