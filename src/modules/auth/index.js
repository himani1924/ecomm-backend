const express = require("express");
const authController = require("./auth.controller");
const authenticate = require("../../shared/middleware/auth");

const router = express.Router();

router.post("/signup", authController.signup);
router.post("/login", authController.loginWithPassword);
router.get("/login", authController.googleLogin);
router.get("/callback", authController.callback);
router.get("/me", authenticate, authController.me);
router.post("/logout", authController.logout);

module.exports = router;
