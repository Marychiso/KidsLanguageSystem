const express = require("express");
const router = express.Router();

const Progress = require("../models/ProgressModel");
const Story = require("../models/StoryModel");
const { requireAuth } = require("../middleware/authMiddleware");

const CONTENT_TYPES = new Set(["lesson", "story", "quiz", "game"]);

function isObjectId(value) {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

// Every progress endpoint requires a valid login token.
router.use(requireAuth);

// Add or update the signed-in user's progress.
router.post("/add", async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({
      message: "Please provide valid progress details."
    });
  }

  const {
    userId,
    contentType,
    contentId,
    title,
    completed,
    score
  } = body;

  // Older clients may still send userId, but it cannot select another user.
  if (
    userId !== undefined &&
    String(userId) !== String(req.user._id)
  ) {
    return res.status(403).json({
      message: "You can only save your own progress."
    });
  }

  if (!CONTENT_TYPES.has(contentType)) {
    return res.status(400).json({
      message: "Content type must be lesson, story, quiz, or game."
    });
  }

  if (!isObjectId(contentId)) {
    return res.status(400).json({
      message: "A valid content ID is required."
    });
  }

  if (completed !== undefined && typeof completed !== "boolean") {
    return res.status(400).json({
      message: "Completed must be true or false."
    });
  }

  if (
    score !== undefined &&
    score !== null &&
    (typeof score !== "number" || !Number.isFinite(score) || score < 0)
  ) {
    return res.status(400).json({
      message: "Score must be a non-negative number or null."
    });
  }

  try {
    let savedTitle;

    if (contentType === "story") {
      const story = await Story.findById(contentId).select("title");

      if (!story) {
        return res.status(404).json({
          message: "This story could not be found."
        });
      }

      // Use the real catalogue title instead of trusting the app.
      savedTitle = story.title;
    } else {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          message: "A title is required."
        });
      }

      savedTitle = title.trim();
    }

    const updates = {
      title: savedTitle,
      completed: completed === undefined ? true : completed
    };

    // Stories do not have a score.
    // For other activities, an omitted score preserves the existing value.
    if (contentType === "story") {
      updates.score = null;
    } else if (score !== undefined) {
      updates.score = score;
    }

    const progress = await Progress.findOneAndUpdate(
      {
        userId: req.user._id,
        contentType,
        contentId
      },
      {
        $set: updates
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(200).json({
      message: "Progress saved successfully",
      progress
    });
  } catch (error) {
    console.error("Save progress failed:", error.name);

    return res.status(500).json({
      message: "Unable to save progress. Please try again."
    });
  }
});

// Preferred endpoint: get the signed-in user's progress.
router.get("/me", async (req, res) => {
  try {
    const progress = await Progress.find({
      userId: req.user._id
    }).sort({ updatedAt: -1 });

    return res.status(200).json(progress);
  } catch (error) {
    console.error("Read progress failed:", error.name);

    return res.status(500).json({
      message: "Unable to load progress. Please try again."
    });
  }
});

// Keep the existing URL working for clients that already use it.
router.get("/user/:userId", async (req, res) => {
  if (!isObjectId(req.params.userId)) {
    return res.status(400).json({
      message: "A valid user ID is required."
    });
  }

  if (
    req.params.userId.toLowerCase() !==
    String(req.user._id).toLowerCase()
  ) {
    return res.status(403).json({
      message: "You can only view your own progress."
    });
  }

  try {
    const progress = await Progress.find({
      userId: req.user._id
    }).sort({ updatedAt: -1 });

    return res.status(200).json(progress);
  } catch (error) {
    console.error("Read progress failed:", error.name);

    return res.status(500).json({
      message: "Unable to load progress. Please try again."
    });
  }
});

module.exports = router;