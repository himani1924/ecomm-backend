const express = require("express");
const productsController = require("./products.controller");
const authenticate = require("../../shared/middleware/auth");
const { requireAdmin } = require("../../shared/middleware/requireRole");

const router = express.Router();

router.get("/", productsController.list);
router.get("/:productId", productsController.getById);

router.post("/", authenticate, requireAdmin, productsController.create);
router.put("/:productId", authenticate, requireAdmin, productsController.update);
router.delete("/:productId", authenticate, requireAdmin, productsController.remove);

module.exports = router;
