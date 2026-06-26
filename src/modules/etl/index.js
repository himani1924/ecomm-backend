const express = require("express");
const authenticate = require("../../shared/middleware/auth");
const { requireAdmin } = require("../../shared/middleware/requireRole");

const router = express.Router();

router.use(authenticate, requireAdmin);

module.exports = router;
