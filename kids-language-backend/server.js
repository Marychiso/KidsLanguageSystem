
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const dns = require("node:dns");

dotenv.config();

// Configure DNS before MongoDB attempts its SRV lookup.
// Each developer can configure this locally in their .env file.
const dnsServers = (process.env.DNS_SERVERS || "")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);

if (dnsServers.length > 0) {
  dns.setServers(dnsServers);
  console.log("Custom DNS servers configured:", dnsServers);
}

const app = express();

app.use(cors());
app.use(express.json());

// API routes
const userRoutes = require("./routes/userRoutes");
const languageRoutes = require("./routes/languageRoutes");
const lessonRoutes = require("./routes/lessonRoutes");

app.use("/api/users", userRoutes);
app.use("/api/languages", languageRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/stories", require("./routes/storyRoutes"));
app.use("/api/quizzes", require("./routes/quizRoutes"));
app.use("/api/games", require("./routes/gameRoutes"));
app.use("/api/progress", require("./routes/progressRoutes"));
app.use("/api/badges", require("./routes/badgeRoutes"));

// Backend health-check route
app.get("/", (req, res) => {
  res.json({
    message: "Kids Language Learning API is running",
    database: mongoose.connection.readyState === 1
      ? "connected"
      : "disconnected"
  });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB BEFORE accepting requests.
async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from environment configuration.");
    }

    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000
    });

    console.log("MongoDB connected successfully");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
