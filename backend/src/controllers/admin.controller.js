const userModel = require("../models/user.model");
const subjectModel = require("../models/subject.model");
const DepartmentModel = require("../models/department.model");
const FacultySubjectModel = require("../models/facultySubject.model");
const facultyModel = require("../models/faculty.model");
const studentModel = require("../models/students.model");

const ROLES = ["student", "faculty", "admin"];

// GET /api/admin/users
async function getAllUser(req, res) {
    const users = await userModel.find().select("-password").sort({ createdAt: -1 });
    res.status(200).json({
        message: users.length ? "Users fetched successfully" : "No users found",
        users,
    });
}

// GET /api/admin/user/:id
async function getUserById(req, res) {
    const user = await userModel.findById(req.params.id).select("-password");
    if (!user) {
        return res.status(404).json({ message: "user not found" });
    }
    res.status(200).json({ message: "user found", user });
}

// PATCH /api/admin/user/:id/role
async function updateUserRole(req, res) {
    const { id } = req.params;
    const { role } = req.body;

    if (!ROLES.includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
    }
    if (id === req.user.id && role !== "admin") {
        return res.status(400).json({ message: "You can't remove your own admin role" });
    }

    const user = await userModel.findById(id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }

    user.role = role;
    await user.save();

    res.status(200).json({
        message: "User role updated successfully",
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
}

// POST /api/admin/create-department
async function createDepartment(req, res) {
    const { name, code, description, hodId, establishedYear, isActive } = req.body;
    if (!name || !code) {
        return res.status(400).json({ message: "name and code are required" });
    }

    const exists = await DepartmentModel.findOne({
        $or: [{ name }, { code: String(code).toUpperCase().trim() }],
    });
    if (exists) {
        return res.status(409).json({ message: "department already exists" });
    }

    const department = await DepartmentModel.create({ name, code, description, hodId, establishedYear, isActive });
    res.status(201).json({ message: "department created", department });
}

// GET /api/admin/departments
async function getAllDepartments(req, res) {
    const departments = await DepartmentModel.find().sort({ code: 1 });
    res.status(200).json({
        message: departments.length ? "Departments fetched successfully" : "No departments found",
        departments,
    });
}

// POST /api/admin/createSubject
async function createSubject(req, res) {
    const { name, code, departmentId, semester, credits, type, description, isActive } = req.body;

    if (code && (await subjectModel.exists({ code: String(code).toUpperCase().trim() }))) {
        return res.status(409).json({ message: "Subject already exists" });
    }
    if (departmentId && !(await DepartmentModel.exists({ _id: departmentId }))) {
        return res.status(400).json({ message: "Department not found" });
    }

    const subject = await subjectModel.create({ name, code, departmentId, semester, credits, type, description, isActive });
    res.status(201).json({ message: "Subject created successfully", subject });
}

// GET /api/admin/getAllSubjects
async function getAllSubjects(req, res) {
    const subjects = await subjectModel.find().sort({ semester: 1, code: 1 });
    res.status(200).json({
        message: subjects.length ? "Subjects fetched successfully" : "No subjects found",
        subjects,
    });
}

// POST /api/admin/assignFacultyToSubject
async function assignFacultyToSubject(req, res) {
    const { facultyId, subjectId } = req.body;

    const [faculty, subject] = await Promise.all([
        facultyModel.findById(facultyId),
        subjectModel.findById(subjectId),
    ]);
    if (!faculty) return res.status(404).json({ message: "Faculty not found" });
    if (!subject) return res.status(404).json({ message: "Subject not found" });

    if (await FacultySubjectModel.exists({ facultyId, subjectId })) {
        return res.status(409).json({ message: "Faculty is already assigned to this subject" });
    }

    const assignSubToFaculty = await FacultySubjectModel.create({ facultyId, subjectId });
    res.status(201).json({ message: "Faculty assigned to subject successfully", assignSubToFaculty });
}

// GET /api/admin/subject-assignments
async function getSubjectAssignments(req, res) {
    const assignments = await FacultySubjectModel.find()
        .populate({ path: "facultyId", select: "facultyId userId", populate: { path: "userId", select: "name" } })
        .populate("subjectId", "name code");
    res.status(200).json({ assignments });
}

/**
 * Creates a User + profile. If the profile fails (e.g. duplicate studentId),
 * the User is removed again so no orphan account is left behind.
 */
async function createUserWithProfile({ userData, profileModel, profileData }) {
    const user = await userModel.create(userData);
    try {
        const profile = await profileModel.create({ ...profileData, userId: user._id });
        return { user, profile };
    } catch (err) {
        await userModel.deleteOne({ _id: user._id });
        throw err;
    }
}

function validateNewUser({ name, email, password }) {
    if (!name || !email || !password) return "name, email and password are required";
    if (String(password).length < 6) return "Password must be at least 6 characters";
    return null;
}

// POST /api/admin/create-student
async function createStudent(req, res) {
    const { name, email, password, phone, studentId, rollNumber, departmentId, semester, section, admissionYear } = req.body;

    const invalid = validateNewUser(req.body);
    if (invalid) return res.status(400).json({ message: invalid });

    if (await userModel.exists({ email: String(email).toLowerCase().trim() })) {
        return res.status(409).json({ message: "Email already exists" });
    }

    const { user, profile: student } = await createUserWithProfile({
        userData: { name, email, password, phone, role: "student" },
        profileModel: studentModel,
        profileData: { studentId, rollNumber, departmentId, semester, section, admissionYear },
    });

    res.status(201).json({
        message: "Student created successfully",
        student: {
            id: student._id,
            name: user.name,
            email: user.email,
            studentId: student.studentId,
            rollNumber: student.rollNumber,
            semester: student.semester,
        },
    });
}

// POST /api/admin/create-faculty
async function createFaculty(req, res) {
    const { name, email, password, phone, facultyId, employeeId, departmentId, designation, qualification, specialization } = req.body;

    const invalid = validateNewUser(req.body);
    if (invalid) return res.status(400).json({ message: invalid });

    if (await userModel.exists({ email: String(email).toLowerCase().trim() })) {
        return res.status(409).json({ message: "Email already exists" });
    }

    const { user, profile: faculty } = await createUserWithProfile({
        userData: { name, email, password, phone, role: "faculty" },
        profileModel: facultyModel,
        profileData: { facultyId, employeeId, departmentId, designation, qualification, specialization, phone },
    });

    res.status(201).json({
        message: "Faculty created successfully",
        faculty: {
            id: faculty._id,
            name: user.name,
            email: user.email,
            facultyId: faculty.facultyId,
            employeeId: faculty.employeeId,
            designation: faculty.designation,
        },
    });
}

// GET /api/admin/students
async function getAllStudents(req, res) {
    const students = await studentModel
        .find()
        .populate("userId", "name email phone")
        .populate("departmentId", "name code")
        .sort({ createdAt: -1 });
    res.status(200).json({ students });
}

// GET /api/admin/faculty
async function getAllFaculty(req, res) {
    const faculty = await facultyModel
        .find()
        .populate("userId", "name email phone")
        .populate("departmentId", "name code")
        .sort({ createdAt: -1 });
    res.status(200).json({ faculty });
}

module.exports = {
    getAllStudents,
    getAllFaculty,
    getAllUser,
    getUserById,
    updateUserRole,
    createDepartment,
    getAllDepartments,
    createSubject,
    getAllSubjects,
    assignFacultyToSubject,
    getSubjectAssignments,
    createFaculty,
    createStudent,
};
