const express = require("express");

const router = express.Router();
const authentication = require("../middlewares/auth.middleware");
const authorization = require("../middlewares/authorization.middleware");
const { validateObjectId } = require("../middlewares/error.middleware");

const markController = require("../controllers/marks.controller");

router.param("id", validateObjectId);

// POST /api/marks/create
router.post("/create", authentication, authorization("faculty", "admin"), markController.create);

// PATCH /api/marks/update/:id   (POST kept for backwards compatibility)
router.patch("/update/:id", authentication, authorization("faculty", "admin"), markController.updateMarks);
router.post("/update/:id", authentication, authorization("faculty", "admin"), markController.updateMarks);

// GET /api/marks/student-marks
router.get("/student-marks", authentication, authorization("student"), markController.getStudentMarks);

// GET /api/marks/getPerformance
router.get("/getPerformance", authentication, authorization("student"), markController.getPerformance);

module.exports = router;
