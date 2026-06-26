const express = require("express");
const authenticate = require("../../shared/middleware/auth");
const { requireUser } = require("../../shared/middleware/requireRole");

const router = express.Router();

router.use(authenticate, requireUser);

module.exports = router;
