const eventBus = require("../../shared/events/eventBus");
const EVENTS = require("../../shared/events/eventTypes");
const productRepository = require("./product.repository");
const { mapProduct, parsePagination } = require("./products.utils");

function validateProductInput(body, { partial = false } = {}) {
  const errors = [];
  const { name, description, price, category } = body;

  if (!partial || name !== undefined) {
    if (!name || typeof name !== "string" || !name.trim()) {
      errors.push("name is required");
    }
  }

  if (!partial || price !== undefined) {
    const parsedPrice = Number(price);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      errors.push("price must be a non-negative number");
    }
  }

  if (description !== undefined && description !== null && typeof description !== "string") {
    errors.push("description must be a string");
  }

  if (category !== undefined && category !== null && typeof category !== "string") {
    errors.push("category must be a string");
  }

  return errors;
}

async function listProducts(query) {
  const { page, limit, search } = parsePagination(query);
  const { items, total } = await productRepository.findAll({ page, limit, search });

  return {
    items: items.map(mapProduct),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 0,
  };
}

async function getProductById(productId) {
  const product = await productRepository.findById(productId);
  return product ? mapProduct(product) : null;
}

async function createProduct(body) {
  const errors = validateProductInput(body);
  if (errors.length > 0) {
    const error = new Error(errors.join("; "));
    error.status = 400;
    throw error;
  }

  const product = await productRepository.create({
    name: body.name.trim(),
    description: body.description?.trim() || null,
    price: Number(body.price),
    category: body.category?.trim() || null,
  });

  eventBus.emit(EVENTS.PRODUCT_CREATED, { productId: product.id });

  return mapProduct(product);
}

async function updateProduct(productId, body) {
  const existing = await productRepository.findById(productId);
  if (!existing) {
    return null;
  }

  const errors = validateProductInput(body, { partial: true });
  if (errors.length > 0) {
    const error = new Error(errors.join("; "));
    error.status = 400;
    throw error;
  }

  const product = await productRepository.update(productId, {
    name: body.name !== undefined ? body.name.trim() : existing.name,
    description:
      body.description !== undefined
        ? body.description?.trim() || null
        : existing.description,
    price: body.price !== undefined ? Number(body.price) : Number(existing.price),
    category:
      body.category !== undefined
        ? body.category?.trim() || null
        : existing.category,
  });

  eventBus.emit(EVENTS.PRODUCT_UPDATED, { productId: product.id });

  return mapProduct(product);
}

async function deleteProduct(productId) {
  const deleted = await productRepository.remove(productId);
  return deleted ? { id: deleted.id } : null;
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
