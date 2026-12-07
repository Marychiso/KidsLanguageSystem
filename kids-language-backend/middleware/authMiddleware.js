const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET;
const ISSUER = "kids-language-backend";
const AUDIENCE = "kids-language-app";

if (!JWT_SECRET || !/^[a-f0-9]{64}$/i.test(JWT_SECRET)) {
  throw new Error(
    "JWT_SECRET must be a generated 64-character hex value in .env."
  );
}

// Only return account information that the app needs.
function publicUser(user) {
  return {
    _id: String(user._id),
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

// Create a login token that expires after one hour.
function createToken(user) {
  return jwt.sign({}, JWT_SECRET, {
    algorithm: "HS256",
    subject: String(user._id),
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: "1h",
  });
}

// Check the token before allowing access to a protected route.
async function requireAuth(req, res, next) {
  const match = /^Bearer\s+(\S+)$/i.exec(
    req.get("Authorization") || ""
  );

  if (!match) {
    return res.status(401).json({
      message: "Please sign in.",
    });
  }

  let payload;

  try {
    payload = jwt.verify(match[1], JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });

    if (
      !payload ||
      typeof payload !== "object" ||
      !Number.isFinite(payload.exp) ||
      typeof payload.sub !== "string" ||
      !/^[a-f0-9]{24}$/i.test(payload.sub)
    ) {
      throw new Error("Invalid subject");
    }
  } catch {
    return res.status(401).json({
      message: "Session invalid or expired. Please sign in again.",
    });
  }

  try {
    const user = await User.findById(payload.sub).select(
      "_id username email createdAt updatedAt"
    );

    if (!user) {
      return res.status(401).json({
        message: "Please sign in again.",
      });
    }

    req.user = user;
  } catch {
    return res.status(500).json({
      message: "Unable to verify your account. Please try again.",
    });
  }

  return next();
}

module.exports = {
  requireAuth,
  createToken,
  publicUser,
};