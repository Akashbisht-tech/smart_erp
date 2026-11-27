const express = require("express");

const router = express.Router();

const authentication = require("../middlewares/auth.middleware");
const authorization = require("../middlewares/authorization.middleware");
const { validateObjectId } = require("../middlewares/error.middleware");

const { createNotice, getNotices, publishNotice } = require("../controllers/notice.controller");

router.param("id", validateObjectId);

// POST /api/notice/create
router.post("/create", authentication, authorization("admin", "faculty"), createNotice);

// GET /api/notice/list  (filtered by role)
router.get("/list", authentication, getNotices);

// PATCH /api/notice/publish/:id
router.patch("/publish/:id", authentication, authorization("admin", "faculty"), publishNotice);

module.exports = router;
