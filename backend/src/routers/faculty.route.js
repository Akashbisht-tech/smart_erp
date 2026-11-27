const express = require("express");

const router = express.Router();

const authentication = require("../middlewares/auth.middleware");
const authorization = require("../middlewares/authorization.middleware");
const facultyController = require("../controllers/faculty.controller")


/**
 * profile, assigned subjects, students
 */

/**
 * POST - /api/faculty/profile
 */
router.post("/profile", authentication, authorization("admin"),facultyController.createFacultyProfile);

/**
 * GET - /api/faculty/assigned-subjects
 */
router.get("/assigned-subjects", authentication, authorization("faculty"),facultyController.seeSubject);


/**
 * GET - /api/faculty/subjects  (assigned subjects with ids)
 */
router.get("/subjects", authentication, authorization("faculty"), facultyController.getMySubjects);

/**
 * GET - /api/faculty/students?subjectId=
 */
router.get("/students", authentication, authorization("faculty", "admin"), facultyController.getStudentsForSubject);


module.exports = router;
