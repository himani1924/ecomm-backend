const express = require("express");
const { checkConnection } = require("../shared/db/pool");
const { success } = require("../shared/apiResponse");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    await checkConnection();
    return success(res, {
      status: "ok",
      db: "connected",
    });
  } catch (err) {
    return success(
      res,
      {
        status: "ok",
        db: "disconnected",
      },
      503
    );
  }
});

module.exports = router;
