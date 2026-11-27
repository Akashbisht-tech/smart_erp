const express = require("express");

const router = express.Router();

const authcontroller = require("../controllers/auth.controller");
const authentication = require("../middlewares/auth.middleware");
const rateLimit = require("../middlewares/rateLimit.middleware");

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: "Too many login attempts. Try again in a few minutes.",
});

/**
 * GET - /api/auth/me
 */
router.get("/me", authentication, authcontroller.meController);

/**
 * POST - /api/auth/register  (first user becomes admin; afterwards admin-only)
 */
router.post("/register", loginLimiter, authcontroller.registrationController);

/**
 * POST - /api/auth/login
 */
router.post("/login", loginLimiter, authcontroller.loginController);

/**
 * POST - /api/auth/refresh
 */
router.post("/refresh", authcontroller.refreshTokenController);

/**
 * POST - /api/auth/logout
 */
router.post("/logout", authcontroller.logoutController);

module.exports = router;
