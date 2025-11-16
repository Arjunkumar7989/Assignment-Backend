const express = require("express");
const app = express();

app.use(express.json());

// Hardcoded API keys for demo purposes
const VALID_API_KEYS = ["123"];
const events = [];

// ---------------------------
// Analytics Event Collection
// ---------------------------
app.post("/api/analytics/collect", (req, res) => {
  try {
    const apiKey = req.headers["x-api-key"];
    if (!apiKey || !VALID_API_KEYS.includes(apiKey)) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const event = req.body;
    if (!event || !event.event) {
      return res.status(400).json({ error: "Event data missing" });
    }

    events.push({ ...event, timestamp: new Date() });

    res.json({
      status: "success",
      message: "Analytics collected successfully",
      body: event,
    });
  } catch (err) {
    console.error("Error collecting analytics:", err);
    res.status(500).json({ error: "internal" });
  }
});

// ---------------------------
// Health Check
// ---------------------------
app.get("/", (req, res) => {
  res.json({ status: "ok", totalEvents: events.length });
});

// ---------------------------
// Optional: Get All Events (for testing)
// ---------------------------
app.get("/api/analytics/events", (req, res) => {
  res.json(events);
});

module.exports = app;
