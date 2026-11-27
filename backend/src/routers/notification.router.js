const express = require("express");

const router = express.Router();

const authentication = require("../middlewares/auth.middleware");
const { validateObjectId } = require("../middlewares/error.middleware");

const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getSmartAlerts,
} = require("../controllers/notification.controller");

router.param("id", validateObjectId);

// GET /api/notification/list
router.get("/list", authentication, getNotifications);

// PATCH /api/notification/read-all
router.patch("/read-all", authentication, markAllAsRead);

// PATCH /api/notification/read/:id
router.patch("/read/:id", authentication, markAsRead);

// GET /api/notification/smart-alerts
router.get("/smart-alerts", authentication, getSmartAlerts);

module.exports = router;
