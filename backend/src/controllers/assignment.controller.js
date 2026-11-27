const fs = require("fs/promises");
const assignmentModel = require("../models/assignments.model");
const studentModel = require("../models/students.model");
const submissionModel = require("../models/submissions.model");
const subjectModel = require("../models/subject.model");
const { getFacultyForUser, assertTeaches } = require("../services/access.service");
const { createNotification } = require("./notification.controller");

// POST /api/assignments/create  (faculty, own subjects only)
async function createAssignment(req, res) {
    const { title, description, subjectId, dueDate, maxMarks, attachment, status } = req.body;

    const faculty = await getFacultyForUser(req.user.id);
    const subject = await subjectModel.findById(subjectId);
    if (!subject) {
        return res.status(404).json({ message: "Subject not found" });
    }
    await assertTeaches(faculty._id, subject._id);

    // Default the target department to the subject's department.
    const assignedTo = req.body.assignedTo || subject.departmentId;
    if (!assignedTo) {
        return res.status(400).json({ message: "This subject has no department; set assignedTo explicitly" });
    }
    if (dueDate && Number.isNaN(new Date(dueDate).getTime())) {
        return res.status(400).json({ message: "Invalid dueDate" });
    }

    const assignment = await assignmentModel.create({
        title,
        description,
        subjectId: subject._id,
        facultyId: faculty._id,
        assignedTo,
        dueDate,
        maxMarks,
        attachment,
        status,
    });

    res.status(201).json({ message: "Assignment created successfully", assignment });
}

// GET /api/assignments/list — scoped by role
async function listAssignments(req, res) {
    const filter = {};

    if (req.user.role === "student") {
        const student = await studentModel.findOne({ userId: req.user.id });
        if (!student) return res.status(404).json({ message: "Student profile not found" });
        const subjects = await subjectModel.find({ semester: student.semester }).select("_id");
        filter.status = { $ne: "draft" };
        filter.subjectId = { $in: subjects.map((s) => s._id) };
        if (student.departmentId) filter.assignedTo = student.departmentId;
    } else if (req.user.role === "faculty") {
        const faculty = await getFacultyForUser(req.user.id);
        filter.facultyId = faculty._id;
    }

    const assignments = await assignmentModel
        .find(filter)
        .sort({ dueDate: 1 })
        .populate("subjectId", "name code")
        .populate("facultyId", "facultyId designation")
        .populate("assignedTo", "name code");

    res.status(200).json({ message: "Assignments fetched successfully", assignments });
}

// POST /api/assignments/submit/:id  (multipart, field "file")
async function submitAssignment(req, res) {
    const cleanup = () => (req.file ? fs.unlink(req.file.path).catch(() => {}) : null);

    if (!req.file) {
        return res.status(400).json({ message: "Please attach a file" });
    }

    try {
        const assignment = await assignmentModel.findById(req.params.id);
        if (!assignment || assignment.status === "draft") {
            await cleanup();
            return res.status(404).json({ message: "Assignment not found" });
        }
        if (assignment.status === "closed") {
            await cleanup();
            return res.status(400).json({ message: "This assignment is closed" });
        }

        const student = await studentModel.findOne({ userId: req.user.id });
        if (!student) {
            await cleanup();
            return res.status(404).json({ message: "Student profile not found" });
        }

        if (await submissionModel.exists({ assignmentId: assignment._id, studentId: student._id })) {
            await cleanup();
            return res.status(409).json({ message: "Assignment already submitted" });
        }

        const submission = await submissionModel.create({
            assignmentId: assignment._id,
            studentId: student._id,
            fileUrl: `/uploads/assignments/${req.file.filename}`,
            status: new Date() > new Date(assignment.dueDate) ? "late" : "submitted",
        });

        res.status(201).json({ message: "Assignment submitted successfully", submission });
    } catch (err) {
        await cleanup();
        throw err;
    }
}

// GET /api/assignments/status/:id
async function assignmentStatus(req, res) {
    const student = await studentModel.findOne({ userId: req.user.id });
    if (!student) {
        return res.status(404).json({ message: "Student profile not found" });
    }

    const submission = await submissionModel
        .findOne({ assignmentId: req.params.id, studentId: student._id })
        .populate("assignmentId", "title description dueDate maxMarks status");

    if (!submission) {
        return res.status(200).json({ message: "Assignment not submitted", status: "pending" });
    }

    res.status(200).json({ message: "Assignment status fetched successfully", submission });
}

// GET /api/assignments/:id/submissions  (faculty who owns it, or admin)
async function listSubmissions(req, res) {
    const assignment = await assignmentModel.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: "Assignment not found" });

    if (req.user.role === "faculty") {
        const faculty = await getFacultyForUser(req.user.id);
        if (!assignment.facultyId.equals(faculty._id)) {
            return res.status(403).json({ message: "Not your assignment" });
        }
    }

    const submissions = await submissionModel
        .find({ assignmentId: assignment._id })
        .populate({ path: "studentId", select: "studentId rollNumber userId", populate: { path: "userId", select: "name" } })
        .sort({ submittedAt: 1 });

    res.status(200).json({ submissions });
}

/**
 * Background job: remind students about assignments due within 24h.
 * Deduplicated — one reminder per student per assignment.
 */
async function generateAssignmentAlerts() {
    try {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        const assignments = await assignmentModel
            .find({ dueDate: { $gte: now, $lte: tomorrow }, status: "published" })
            .populate("subjectId", "semester");

        for (const assignment of assignments) {
            const students = await studentModel.find({
                departmentId: assignment.assignedTo,
                ...(assignment.subjectId?.semester ? { semester: assignment.subjectId.semester } : {}),
                status: "active",
            });
            const submitted = new Set(
                (await submissionModel.find({ assignmentId: assignment._id }).select("studentId"))
                    .map((s) => s.studentId.toString())
            );

            for (const student of students) {
                if (submitted.has(student._id.toString())) continue;
                await createNotification({
                    userId: student.userId,
                    title: "Assignment Due Soon",
                    message: `${assignment.title} is due soon. Please submit it before the deadline.`,
                    type: "smart_alert",
                    relatedId: assignment._id,
                    dedupe: true,
                });
            }
        }
    } catch (error) {
        console.error("Assignment smart alert error:", error.message);
    }
}

module.exports = {
    createAssignment,
    listAssignments,
    submitAssignment,
    assignmentStatus,
    listSubmissions,
    generateAssignmentAlerts,
};
