// src/app.js
const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");

const app = express();
app.use(express.json());

// ---------------------------
// MongoDB Connection
// ---------------------------
mongoose
  .connect("mongodb://127.0.0.1:27017/analyticsDB")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

// ---------------------------
// Mongoose Schemas
// ---------------------------
const apiKeySchema = new mongoose.Schema({
  appId: String,
  appName: String,
  apiKey: String,
  active: { type: Boolean, default: true },
});

const eventSchema = new mongoose.Schema({
  appId: String,
  event: String,
  userId: String,
  url: String,
  device: String,
  metadata: Object,
  ipAddress: String,
  timestamp: { type: Date, default: Date.now },
});

const ApiKey = mongoose.model("ApiKey", apiKeySchema);
const Event = mongoose.model("Event", eventSchema);

// ---------------------------
// Basic Rate Limiting
// ---------------------------
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests from this IP, please try again later",
});
app.use(limiter);

// ---------------------------
// API KEY MANAGEMENT
// ---------------------------

// Register a new app → Generates API key automatically
app.post("/api/auth/register", async (req, res) => {
  const { appName } = req.body;
  if (!appName) return res.status(400).json({ error: "appName is required" });

  const newKey = crypto.randomBytes(16).toString("hex");
  const appId = crypto.randomBytes(8).toString("hex");

  const apiKeyDoc = new ApiKey({ appId, appName, apiKey: newKey });
  await apiKeyDoc.save();

  res.json({ appId, apiKey: newKey });
});

// Get existing API key
app.get("/api/auth/api-key", async (req, res) => {
  const { appId } = req.query;
  if (!appId) return res.status(400).json({ error: "appId is required" });

  const appData = await ApiKey.findOne({ appId, active: true });
  if (!appData)
    return res.status(404).json({ error: "API key not found or inactive" });

  res.json({ appId: appData.appId, apiKey: appData.apiKey });
});

// Revoke an API key
app.post("/api/auth/revoke", async (req, res) => {
  const { apiKey } = req.body;
  if (!apiKey) return res.status(400).json({ error: "apiKey is required" });

  const appData = await ApiKey.findOne({ apiKey });
  if (!appData) return res.status(404).json({ error: "API key not found" });

  appData.active = false;
  await appData.save();

  res.json({
    message: "API key revoked successfully",
    apiKey: appData.apiKey,
  });
});

// ---------------------------
// ANALYTICS COLLECTION
// ---------------------------
app.post("/api/analytics/collect", async (req, res) => {
  try {
    const apiKey = req.headers["x-api-key"];

    // Validate API key
    const appData = await ApiKey.findOne({ apiKey, active: true });
    if (!appData) return res.status(401).json({ error: "Unauthorized" });

    const event = req.body;
    if (!event || !event.event)
      return res.status(400).json({ error: "Event data missing" });

    // Save event
    const eventDoc = new Event({
      ...event,
      appId: appData.appId,
      ipAddress: req.ip,
    });
    await eventDoc.save();

    res.json({
      status: "success",
      message: "Analytics collected successfully",
      body: event,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "internal" });
  }
});

// ---------------------------
// ANALYTICS ENDPOINTS
// ---------------------------

// Event Summary
app.get("/api/analytics/event-summary", async (req, res) => {
  const { event, startDate, endDate, app_id } = req.query;

  let filter = {};
  if (event) filter.event = event;
  if (app_id) filter.appId = app_id;
  if (startDate || endDate) filter.timestamp = {};
  if (startDate) filter.timestamp.$gte = new Date(startDate);
  if (endDate) filter.timestamp.$lte = new Date(endDate);

  const events = await Event.find(filter);

  const count = events.length;
  const uniqueApps = new Set(events.map((e) => e.appId)).size;

  const deviceData = events.reduce((acc, e) => {
    acc[e.device] = (acc[e.device] || 0) + 1;
    return acc;
  }, {});

  res.json({ event: event || "all", count, uniqueApps, deviceData });
});

// User Stats
app.get("/api/analytics/user-stats", async (req, res) => {
  const { userId } = req.query;
  if (!userId)
    return res.status(400).json({ error: "userId is required" });

  const userEvents = await Event.find({ userId });
  if (!userEvents.length)
    return res.status(404).json({ error: "No events found for this user" });

  const lastEvent = userEvents[userEvents.length - 1];

  res.json({
    userId,
    totalEvents: userEvents.length,
    deviceDetails: lastEvent.metadata || {},
    ipAddress: lastEvent.ipAddress || "N/A",
  });
});

// ---------------------------
// Basic Test Route
// ---------------------------
app.get("/", (req, res) => {
  res.json({ status: "ok" });
});

module.exports = app;
