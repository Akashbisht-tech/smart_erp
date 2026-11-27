const express = require("express");
const router = express.Router();

const { queryAIController } = require("../controllers/ai.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const authorization = require("../middlewares/authorization.middleware");
const rateLimit = require("../middlewares/rateLimit.middleware");

// AI calls cost money — limit per user.
const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 30,
    key: (req) => req.user.id,
    message: "You've reached the AI assistant limit for this hour. Please try again later.",
});

/**
 * POST - /api/ai/query
 */
router.post("/query", authMiddleware, authorization("student"), aiLimiter, queryAIController);

module.exports = router;
