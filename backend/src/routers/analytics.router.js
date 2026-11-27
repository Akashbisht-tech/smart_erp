const express = require("express");

const router = express.Router();

const authentication = require("../middlewares/auth.middleware");
const authorization = require("../middlewares/authorization.middleware");

const {
    getAttendanceAnalytics,
    getMarksAnalytics,
    getRiskAnalysis,
    getDashboardAnalytics,
} = require("../controllers/analytics.controller");

const studentOnly = [authentication, authorization("student")];

// GET /api/analytics/attendance
router.get("/attendance", ...studentOnly, getAttendanceAnalytics);

// GET /api/analytics/marks
router.get("/marks", ...studentOnly, getMarksAnalytics);

// GET /api/analytics/risk-analysis
router.get("/risk-analysis", ...studentOnly, getRiskAnalysis);

// GET /api/analytics/dashboard   ("/dashborad" kept as an alias for old clients)
router.get(["/dashboard", "/dashborad"], ...studentOnly, getDashboardAnalytics);

module.exports = router;
