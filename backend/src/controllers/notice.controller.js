const Notice = require("../models/notices.model");
const Student = require("../models/students.model");
const Faculty = require("../models/faculty.model");

const TARGETS = ["all", "student", "faculty", "admin"];

// POST /api/notice/create
const createNotice = async (req, res) => {
  const { title, content, targetRole, departmentId, attachment, expiresAt } = req.body;

  if (targetRole && !TARGETS.includes(targetRole)) {
    return res.status(400).json({ success: false, message: "Invalid targetRole" });
  }
  if (attachment && !/^https?:\/\//i.test(attachment)) {
    return res.status(400).json({ success: false, message: "Attachment must be an http(s) link" });
  }

  const notice = await Notice.create({
    title,
    content,
    createdBy: req.user.id,
    targetRole,
    departmentId,
    attachment,
    expiresAt,
    isPublished: false,
  });

  res.status(201).json({ success: true, message: "Notice created successfully", notice });
};

// GET /api/notice/list
// Admins see everything. Faculty see published notices for them plus their own drafts.
// Students see only published, unexpired notices aimed at them / their department.
const getNotices = async (req, res) => {
  const { role, id } = req.user;
  let filter = {};

  if (role !== "admin") {
    const profile = role === "student"
      ? await Student.findOne({ userId: id }).select("departmentId")
      : await Faculty.findOne({ userId: id }).select("departmentId");

    const visible = {
      isPublished: true,
      targetRole: { $in: ["all", role] },
      $and: [
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
        { $or: [{ departmentId: null }, ...(profile?.departmentId ? [{ departmentId: profile.departmentId }] : [])] },
      ],
    };
    filter = role === "faculty" ? { $or: [visible, { createdBy: id }] } : visible;
  }

  const notices = await Notice.find(filter)
    .populate("createdBy", "name role")
    .populate("departmentId", "name code")
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(200);

  res.status(200).json({ success: true, count: notices.length, notices });
};

// PATCH /api/notice/publish/:id  (author or admin)
const publishNotice = async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return res.status(404).json({ success: false, message: "Notice not found" });
  }
  if (req.user.role !== "admin" && notice.createdBy.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: "You can only publish your own notices" });
  }
  if (notice.isPublished) {
    return res.status(400).json({ success: false, message: "Notice is already published" });
  }

  notice.isPublished = true;
  notice.publishedAt = new Date();
  await notice.save();

  res.status(200).json({ success: true, message: "Notice published successfully", notice });
};

module.exports = { createNotice, getNotices, publishNotice };
