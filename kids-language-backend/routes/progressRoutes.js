
const express = require("express");
const router = express.Router();

const Progress = require("../models/ProgressModel");
const Lesson = require("../models/LessonModel");
const Story = require("../models/StoryModel");
const Quiz = require("../models/QuizModel");
const Game = require("../models/GameModel");

const { requireAuth } = require("../middleware/authMiddleware");

// Supported activity types.
const CONTENT_TYPES = new Set([
  "lesson",
  "story",
  "quiz",
  "game"
]);

// Match each activity type to its database model.
const CONTENT_MODELS = {
  lesson: Lesson,
  story: Story,
  quiz: Quiz,
  game: Game
};

// Validate MongoDB ObjectId format.
function isObjectId(value) {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{24}$/i.test(value)
  );
}

// Every progress endpoint requires authentication.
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
    completed,
    score
  } = body;

  // A client cannot save progress for another learner.
  if (
    userId !== undefined &&
    String(userId) !== String(req.user._id)
  ) {
    return res.status(403).json({
      message: "You can only save your own progress."
    });
  }

  // Validate activity type.
  if (!CONTENT_TYPES.has(contentType)) {
    return res.status(400).json({
      message: "Content type must be lesson, story, quiz, or game."
    });
  }

  // Validate content ID format.
  if (!isObjectId(contentId)) {
    return res.status(400).json({
      message: "A valid content ID is required."
    });
  }

  // Validate completion status.
  if (completed !== undefined && typeof completed !== "boolean") {
    return res.status(400).json({
      message: "Completed must be true or false."
    });
  }

  // Validate score.
  if (
    score !== undefined &&
    score !== null &&
    (
      typeof score !== "number" ||
      !Number.isFinite(score) ||
      score < 0
    )
  ) {
    return res.status(400).json({
      message: "Score must be a non-negative number or null."
    });
  }

  try {
    // Select the correct database model.
    const ContentModel = CONTENT_MODELS[contentType];

    // Verify that the activity actually exists.
    const content = await ContentModel
      .findById(contentId)
      .select("title")
      .lean();

    // Reject nonexistent or incorrectly classified activities.
    if (!content) {
      return res.status(404).json({
        message: `This ${contentType} could not be found.`
      });
    }

    // Use the official activity title from the database.
    const updates = {
      title: content.title,
      completed: completed === undefined ? true : completed
    };

    // Stories do not have scores.
    // Other activities preserve an existing score if omitted.
    if (contentType === "story") {
      updates.score = null;
    } else if (score !== undefined) {
      updates.score = score;
    }

    // Update existing progress or create a new record.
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

// Shared handler for retrieving the signed-in learner's progress.
async function getOwnProgress(req, res) {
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
}

// Preferred endpoint.
router.get("/me", getOwnProgress);

// Compatibility alias.
router.get("/user", getOwnProgress);

// Preserve the existing URL for older clients.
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

  return getOwnProgress(req, res);
});

module.exports = router;
