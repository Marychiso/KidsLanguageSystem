const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    // Incremented after a password change to invalidate older sessions.
    tokenVersion: { type: Number, default: 0, min: 0 },

    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/,
    },

    // Hide old passwords until we convert them into hashes.
    password: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", function () {
  if (this.isModified("password") && this.password !== undefined) {
    throw new Error("Store a passwordHash, not a plain-text password.");
  }
});

userSchema.set("toJSON", {
  transform(_document, result) {
    delete result.password;
    delete result.passwordHash;
    delete result.__v;
    delete result.tokenVersion;

    return result;
  },
});

module.exports = mongoose.model("User", userSchema);
