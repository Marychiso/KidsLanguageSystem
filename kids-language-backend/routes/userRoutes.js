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

const dummyHash = bcrypt.hash(
  "Unused dummy password for timing checks",
  HASH_ROUNDS
);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many attempts. Please try again in 15 minutes.",
  },
});

const profileLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many profile updates. Please try again later.",
  },
});

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Register an account.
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

    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);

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

// Log in with an existing account.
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
    const user = await User.findOne({
      username: body.username.trim(),
    }).select("+passwordHash");

    const hash =
      user && user.passwordHash
        ? user.passwordHash
        : await dummyHash;

    const matches = await bcrypt.compare(body.password, hash);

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

// Get the signed-in account.
router.get("/me", requireAuth, (req, res) => {
  return res.json({
    user: publicUser(req.user),
  });
});

// Update only the signed-in learner's username.
// The account ID comes from the verified login token.
router.patch("/me", requireAuth, profileLimiter, async (req, res) => {
  const body = req.body;

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.username !== "string"
  ) {
    return res.status(400).json({
      message: "Please provide a username.",
    });
  }

  // Password, email, account ID and privileges cannot be changed here.
  if (Object.keys(body).some((key) => key !== "username")) {
    return res.status(400).json({
      message: "This endpoint only accepts a username.",
    });
  }

  const username = body.username.trim();

  if (username.length < 3 || username.length > 50) {
    return res.status(400).json({
      message: "Username must contain 3 to 50 characters.",
    });
  }

  try {
    const alreadyUsed = await User.exists({
      username,
      _id: { $ne: req.user._id },
    });

    if (alreadyUsed) {
      return res.status(409).json({
        message: "That username is already taken. Choose another.",
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      { _id: req.user._id },
      { $set: { username } },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedUser) {
      return res.status(401).json({
        message: "Please sign in again.",
      });
    }

    return res.json({
      message: "Username updated successfully.",
      user: publicUser(updatedUser),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "That username is already taken. Choose another.",
      });
    }

    return res.status(500).json({
      message: "Unable to update your username. Please try again.",
    });
  }
});

// Password changes require both a valid session and the current password.
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many password attempts. Please try again in 15 minutes." },
});

router.post("/password", requireAuth, passwordLimiter, async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      typeof body.currentPassword !== "string" ||
      typeof body.newPassword !== "string" ||
      !body.currentPassword || bcrypt.truncates(body.currentPassword)) {
    return res.status(400).json({ message: "Enter your current password and a new password." });
  }
  if (Object.keys(body).some((key) => !["currentPassword", "newPassword"].includes(key))) {
    return res.status(400).json({ message: "Only currentPassword and newPassword are accepted." });
  }
  if (Array.from(body.newPassword).length < 15 || bcrypt.truncates(body.newPassword)) {
    return res.status(400).json({
      message: "Use at least 15 characters and no more than 72 UTF-8 bytes for your new password.",
    });
  }
  if (body.currentPassword === body.newPassword) {
    return res.status(400).json({ message: "Choose a password different from your current password." });
  }
  try {
    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user) return res.status(401).json({ message: "Please sign in again." });
    if (!user.passwordHash || !(await bcrypt.compare(body.currentPassword, user.passwordHash))) {
      // 400 avoids logging the learner out merely for mistyping their password.
      return res.status(400).json({ message: "Your current password is incorrect." });
    }
    const passwordHash = await bcrypt.hash(body.newPassword, HASH_ROUNDS);
    // Compare-and-set prevents a concurrent change from overwriting a newer password.
    const updated = await User.findOneAndUpdate(
      { _id: user._id, passwordHash: user.passwordHash },
      { $set: { passwordHash }, $inc: { tokenVersion: 1 }, $unset: { password: "" } },
      { returnDocument: "after", runValidators: true }
    );
    if (!updated) {
      return res.status(409).json({ message: "Your password changed during this request. Sign in again." });
    }
    return res.json({
      message: "Password changed. Please sign in with your new password.",
      passwordChanged: true,
    });
  } catch {
    return res.status(500).json({ message: "Unable to change your password. Please try again." });
  }
});


module.exports = router;