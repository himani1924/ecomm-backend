const express = require("express");
const authController = require("./auth.controller");
const authenticate = require("../../shared/middleware/auth");

const router = express.Router();

router.get("/login", authController.login);
router.get("/callback", authController.callback);
router.get("/me", authenticate, authController.me);
router.post("/logout", authController.logout);

module.exports = router;
