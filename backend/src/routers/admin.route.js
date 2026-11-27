const express = require("express");

const router = express.Router();

const authentication = require("../middlewares/auth.middleware");
const authorization = require("../middlewares/authorization.middleware");
const { validateObjectId } = require("../middlewares/error.middleware");
const adminController = require("../controllers/admin.controller");

// Every admin route requires an authenticated admin.
router.use(authentication, authorization("admin"));
router.param("id", validateObjectId);

// Users
router.get("/users", adminController.getAllUser);
router.get("/user/:id", adminController.getUserById);
router.patch("/user/:id/role", adminController.updateUserRole);

// Departments
router.post("/create-department", adminController.createDepartment);
router.get("/departments", adminController.getAllDepartments);

// Subjects
router.post("/createSubject", adminController.createSubject);
router.get("/getAllSubjects", adminController.getAllSubjects);
router.post("/assignFacultyToSubject", adminController.assignFacultyToSubject);
router.get("/subject-assignments", adminController.getSubjectAssignments);

// People
router.post("/create-student", adminController.createStudent);
router.post("/create-faculty", adminController.createFaculty);
router.get("/students", adminController.getAllStudents);
router.get("/faculty", adminController.getAllFaculty);

module.exports = router;
