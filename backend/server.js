// Server - Main entry point for the NeutronTech backend
const { Pool } = require("pg");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");
const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = express();

// Trust proxy - Render serves the app behind a proxy, so req.protocol must read the forwarded HTTPS value
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;

// CORS - Allow requests from the frontend origin
// FRONTEND_URL accepts a comma-separated list (e.g. the Vercel URL plus local dev origins)
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:63342")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / non-browser requests (no Origin header) and listed origins
      callback(null, !origin || allowedOrigins.includes(origin));
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }),
);

app.use(express.json());
app.use("/images", express.static(path.join(__dirname, "..", "frontend", "images")));
app.use(express.static(path.join(__dirname, "../frontend")));

// Database - Connect to PostgreSQL using the connection string from environment variables
// SSL - Render's internal hostnames (e.g. "dpg-xxxx-a") have no dots and do not use SSL;
// external URLs (e.g. "*.render.com") require it. DB_SSL=true/false overrides the detection.
function shouldUseSsl(connectionString) {
  if (process.env.DB_SSL) return process.env.DB_SSL === "true";
  if (process.env.NODE_ENV !== "production" || !connectionString) return false;
  try {
    return new URL(connectionString).hostname.includes(".");
  } catch {
    return true;
  }
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: shouldUseSsl(process.env.DATABASE_URL)
    ? { rejectUnauthorized: false }
    : false,
});

// Init - Create the products table and load the seed data if the table is empty
async function initDatabase() {
  const schema = fs.readFileSync(path.join(__dirname, "db", "schema.sql"), "utf8");
  await pool.query(schema);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM products");
  if (rows[0].count === 0) {
    const seed = fs.readFileSync(path.join(__dirname, "db", "seed.sql"), "utf8");
    await pool.query(seed);
    console.log("Database seeded with sample products");
  }
  console.log("Connected to PostgreSQL database");
}

initDatabase().catch((err) => {
  console.error("Database initialization failed:", err);
});

// Rate limit - Each IP can send a limited number of chat messages to protect the Gemini API quota
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    reply: "Too many messages. Please wait a few minutes and try again.",
  },
});

// Chat endpoint - Receive the conversation history from the client to avoid mixing sessions
app.post("/chat", chatLimiter, async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    // Validate the message before using it
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ reply: "No message provided" });
    }
    if (message.length > 500) {
      return res
        .status(400)
        .json({ reply: "Message is too long (max 500 characters)" });
    }

    // Keep only valid turns from the client history and limit it to the last 20 turns
    const clientHistory = (Array.isArray(history) ? history : [])
      .filter(
        (turn) =>
          (turn?.role === "user" || turn?.role === "model") &&
          typeof turn?.parts?.[0]?.text === "string",
      )
      .map((turn) => ({
        role: turn.role,
        parts: [{ text: turn.parts[0].text }],
      }))
      .slice(-20);

    // Gemini requires the history to start with a user turn
    while (clientHistory.length > 0 && clientHistory[0].role !== "user") {
      clientHistory.shift();
    }

    // Load current products to give the bot context about available inventory
    const result = await pool.query(
      "SELECT name, description, price FROM products LIMIT 5",
    );

    const productInfo = result.rows
      .map((p) => `${p.name}: ${p.description}: ${p.price}`)
      .join("\n");

    // The product context is added on every request so the bot never loses it
    const systemContext = `Available products information:\n${productInfo}\n\nAnswer the user based on this information and be helpful.`;

    const historyChat = [
      { role: "user", parts: [{ text: systemContext }] },
      {
        role: "model",
        parts: [
          {
            text: "Understood. I have loaded the product information. How can I help you?",
          },
        ],
      },
      ...clientHistory,
    ];

    // Initialize the Gemini AI client using the API key from environment variables
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.5-pro",
    });

    // The new message is sent through sendMessage, not added to the history, to avoid sending it twice
    const chat = model.startChat({ history: historyChat });
    const chatResult = await chat.sendMessage(message);
    const text = chatResult.response.text();

    res.json({ reply: text });
  } catch (error) {
    console.error("Detailed error in /chat endpoint:", error);

    // Return specific error messages based on the type of failure
    let errorMessage =
      "Sorry, I am having trouble responding. Please try again later.";

    const msg = String(error?.message || "");
    if (msg.includes("API key not valid")) {
      errorMessage =
        "Configuration error: The API key is not valid. Please verify your Google AI key.";
    } else if (
      msg.includes("Quota exceeded") ||
      msg.includes("RESOURCE_EXHAUSTED")
    ) {
      errorMessage =
        "Usage limit exceeded at the moment. Please try again later.";
    } else if (
      msg.includes("Model") &&
      msg.includes("not found")
    ) {
      errorMessage = "Configuration error: The specified model does not exist.";
    }

    res.status(500).json({ reply: errorMessage });
  }
});

// Get all products filtered by category
app.get("/api/products/category/:category", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, description, price, image, stock, category FROM products WHERE category = $1",
      [req.params.category],
    );

    // Attach the full image URL to each product before sending the response
    const rows = result.rows.map((product) => ({
      ...product,
      imageUrl: product.image
        ? `${req.protocol}://${req.get("host")}/images/${path.basename(product.image)}`
        : null,
    }));

    res.json(rows);
  } catch (error) {
    console.error("Error getting products by category:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Decrease product stock by the given quantity (called when adding to cart)
app.post("/api/products/decrement-stock", async (req, res) => {
  const { id, quantity } = req.body;
  const qty = Math.max(1, Number(quantity) || 1);

  if (id === undefined || id === null || Number.isNaN(Number(id))) {
    return res.status(400).json({ error: "Missing or invalid id" });
  }

  try {
    await pool.query(
      "UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1",
      [qty, Number(id)],
    );
    res.json({ success: true });
  } catch (error) {
    console.error("Error decrementing stock:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Increase product stock by the given quantity (called when removing from cart)
app.post("/api/products/increment-stock", async (req, res) => {
  const { id, quantity } = req.body;
  const qty = Math.max(1, Number(quantity) || 1);

  if (id === undefined || id === null || Number.isNaN(Number(id))) {
    return res.status(400).json({ error: "Missing or invalid id" });
  }

  try {
    await pool.query("UPDATE products SET stock = stock + $1 WHERE id = $2", [
      qty,
      Number(id),
    ]);
    res.json({ success: true });
  } catch (error) {
    console.error("Error incrementing stock:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Health check endpoint - Used by Render to verify the server is running
app.get("/health", (req, res) => {
  res.json({ status: "Server is running" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Global error handlers to prevent the server from crashing on unhandled errors
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});
