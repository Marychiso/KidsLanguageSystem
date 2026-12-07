const express = require("express");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");

const User = require("../models/User");

const {
  requireAuth,
  createToken,
  publicUser,
} = require("../middleware/authMiddleware");

const router = express.Router();
const HASH_ROUNDS = 12;

// Keeps password-checking work similar when an account does not exist.
const dummyHash = bcrypt.hash(
  "Unused dummy password for timing checks",
  HASH_ROUNDS
);

// Limit registration and login attempts from each IP address.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many attempts. Please try again in 15 minutes.",
  },
});

// Prevent caching of authentication responses.
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// POST /api/users/register
router.post("/register", authLimiter, async (req, res) => {
  const body = req.body || {};

  if (
    typeof body.username !== "string" ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    return res.status(400).json({
      message: "Username, email, and password are required.",
    });
  }

  const username = body.username.trim();
  const email = body.email.trim().toLowerCase();
  const password = body.password;

  if (username.length < 3 || username.length > 50) {
    return res.status(400).json({
      message: "Username must contain 3 to 50 characters.",
    });
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return res.status(400).json({
      message: "Enter a valid email address.",
    });
  }

  if (
    Array.from(password).length < 15 ||
    bcrypt.truncates(password)
  ) {
    return res.status(400).json({
      message:
        "Use at least 15 characters and no more than 72 UTF-8 bytes for your password.",
    });
  }

  try {
    const [usernameExists, emailExists] = await Promise.all([
      User.exists({ username }),
      User.exists({ email }).collation({
        locale: "en",
        strength: 2,
      }),
    ]);

    if (usernameExists || emailExists) {
      return res.status(409).json({
        message:
          "An account with that username or email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(
      password,
      HASH_ROUNDS
    );

    // Accept only these fields.
    // Clients cannot choose account privileges.
    const user = await User.create({
      username,
      email,
      passwordHash,
    });

    return res.status(201).json({
      message: "User registered successfully",
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    // Also handles duplicate accounts created by simultaneous requests.
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "An account with that username or email already exists.",
      });
    }

    return res.status(500).json({
      message: "Unable to register. Please try again.",
    });
  }
});

// POST /api/users/login
router.post("/login", authLimiter, async (req, res) => {
  const body = req.body || {};

  if (
    typeof body.username !== "string" ||
    typeof body.password !== "string" ||
    !body.username.trim() ||
    body.username.length > 1000 ||
    !body.password ||
    bcrypt.truncates(body.password)
  ) {
    return res.status(400).json({
      message: "Enter a valid username and password.",
    });
  }

  try {
    // Usernames retain their existing spelling and capitalization.
    const user = await User.findOne({
      username: body.username.trim(),
    }).select("+passwordHash");

    const hash =
      user && user.passwordHash
        ? user.passwordHash
        : await dummyHash;

    const matches = await bcrypt.compare(
      body.password,
      hash
    );

    if (!user || !user.passwordHash || !matches) {
      return res.status(401).json({
        message: "Invalid username or password.",
      });
    }

    return res.json({
      message: "Login successful",
      token: createToken(user),
      user: publicUser(user),
    });
  } catch {
    return res.status(500).json({
      message: "Unable to log in. Please try again.",
    });
  }
});

// GET /api/users/me
// Requires a valid token in the Authorization header.
router.get("/me", requireAuth, (req, res) => {
  return res.json({
    user: publicUser(req.user),
  });
});

module.exports = router;