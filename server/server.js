const crypto = require("crypto");
const express = require("express");
const cors = require("cors");

const dashboard = require("./routes/dashboard");
const vehicles = require("./routes/vehicles");
const training = require("./routes/training");
const commandText = require("./routes/commandText");
const drivers = require("./routes/drivers");
const modifications = require("./routes/modifications");
const repairs = require("./routes/repairs"); // Add this
const launchers = require("./routes/launchers");
const ngen = require("./routes/ngen");
const documents = require("./routes/documents");
const dynamicColumns = require("./routes/dynamic_columns");
const ceme = require("./routes/ceme");
const maintenanceLogs = require("./routes/maintenance-logs");
const SERVER_PORT = 4999;

// Compare hashes so the check takes the same time for any wrong key
function sameKey(a, b) {
  const hash = (text) => crypto.createHash("sha256").update(String(text)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

function startServer(accessKey) {
  if (!accessKey) throw new Error("Server access key is missing");

  const app = express();

  app.use(cors({ exposedHeaders: ["Content-Disposition"] }));

  // Every request must carry the access key shown in Settings on the server PC
  app.use((req, res, next) => {
    if (sameKey(req.get("x-access-key") || "", accessKey)) return next();
    res.status(401).json({ error: "Wrong access key. Check Settings." });
  });

  app.use(express.json());

  app.use("/api/dashboard", dashboard);
  app.use("/api/vehicles", vehicles);
  app.use("/api/training", training);
  app.use("/api/command-text", commandText);
  app.use("/api/drivers", drivers);
  app.use("/api/modifications", modifications);
  app.use("/api/repairs", repairs);
  app.use("/api/launchers", launchers);
  app.use("/api/ngen", ngen);
  app.use("/api/documents", documents);
  app.use("/api/dynamic_columns", dynamicColumns);
  app.use("/api/ceme", ceme);
  app.use("/api/maintenance-logs", maintenanceLogs);

  app.use((err, req, res, next) => {
    console.error("API Error:", err);
    res.status(err.status || 500).json({ error: err.message });
  });

  app.listen(SERVER_PORT, "0.0.0.0", () => {
    console.log(`API server running on ${SERVER_PORT}`);
  });
}

module.exports = { startServer };
