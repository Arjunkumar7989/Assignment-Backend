// src/server.js

const app = require("./app");
const mongoose = require("mongoose");
require("dotenv").config();

// Use PORT from .env but fallback to 3000
const PORT = process.env.PORT || 3000;

// ---- Graceful Server Handling ----
let server;

// ---- MongoDB Connection (Optional) ----
if (process.env.MONGO_URL) {
  mongoose
    .connect(process.env.MONGO_URL, { dbName: "analytics" })
    .then(() => console.log("✅ MongoDB connected"))
    .catch((err) =>
      console.log("❌ MongoDB connection failed:", err.message)
    );
} else {
  console.log("⚠️ No MONGO_URL found in .env — running without database");
}

// ---- Start Server with Error Handling ----
const startServer = () => {
  try {
    server = app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });

    // Handle port already in use
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`❌ PORT ${PORT} already in use. Trying a new port...`);
        setTimeout(() => {
          const newPort = PORT + 1;
          server = app.listen(newPort, () =>
            console.log(`✅ Server auto-recovered at http://localhost:${newPort}`)
          );
        }, 1000);
      } else {
        console.error("Server Error:", err);
      }
    });

  } catch (error) {
    console.error("Fatal Server Error:", error);
  }
};

startServer();

// ---- Graceful Shutdown ----
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down server...");
  if (server) server.close();
  process.exit(0);
});
