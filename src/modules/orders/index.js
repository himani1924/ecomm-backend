const express = require("express");
const ordersController = require("./orders.controller");
const authenticate = require("../../shared/middleware/auth");
const { requireAdmin, requireUser } = require("../../shared/middleware/requireRole");

const router = express.Router();

router.post("/", authenticate, requireUser, ordersController.create);
router.get("/my", authenticate, requireUser, ordersController.listMine);
router.get("/", authenticate, requireAdmin, ordersController.listAll);
router.get("/:orderId", authenticate, requireUser, ordersController.getById);
router.patch(
  "/:orderId/status",
  authenticate,
  requireAdmin,
  ordersController.updateStatus
);

module.exports = router;
