const express = require("express");

const router = express.Router();

const authentication = require("../middlewares/auth.middleware");
const authorization = require("../middlewares/authorization.middleware");
const { validateObjectId } = require("../middlewares/error.middleware");
const assignmentController = require("../controllers/assignment.controller");
const upload = require("../middlewares/upload.middleware");

router.param("id", validateObjectId);

// POST /api/assignments/create
router.post("/create", authentication, authorization("faculty"), assignmentController.createAssignment);

// GET /api/assignments/list  (scoped by role)
router.get("/list", authentication, assignmentController.listAssignments);

// POST /api/assignments/submit/:id
router.post("/submit/:id", authentication, authorization("student"), upload.single("file"), assignmentController.submitAssignment);

// GET /api/assignments/status/:id
router.get("/status/:id", authentication, authorization("student"), assignmentController.assignmentStatus);

// GET /api/assignments/:id/submissions
router.get("/:id/submissions", authentication, authorization("faculty", "admin"), assignmentController.listSubmissions);

module.exports = router;
