const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const config = require("./config/env");
const healthRouter = require("./routes/health");
const authRouter = require("./modules/auth");
const productsRouter = require("./modules/products");
const ordersRouter = require("./modules/orders");
const analyticsRouter = require("./modules/analytics");
const etlRouter = require("./modules/etl");
const { failure } = require("./shared/apiResponse");
const errorHandler = require("./shared/middleware/errorHandler");

const app = express();

app.use(
  cors({
    origin: config.frontendUrl,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/etl", etlRouter);

app.use((req, res) => {
  return failure(res, "Not found", 404);
});

app.use(errorHandler);

module.exports = app;
