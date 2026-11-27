const Notification = require("../models/notifications.model");

/**
 * Internal helper (not a route). Never throws — a failed notification
 * must not break the request that triggered it.
 *  dedupe: skip if an unread notification of the same type + reference already exists.
 */
const createNotification = async ({
  userId,
  title,
  message,
  type = "general",
  relatedId,
  dedupe = false,
}) => {
  try {
    if (dedupe) {
      const existing = await Notification.exists({ userId, type, referenceId: relatedId, isRead: false });
      if (existing) return null;
    }
    return await Notification.create({
      userId,
      title,
      message,
      type,
      referenceId: relatedId,
      isRead: false,
    });
  } catch (error) {
    console.error("Notification creation error:", error.message);
    return null;
  }
};

const getNotifications = async (req, res) => {
  const notifications = await Notification.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(200);

  res.status(200).json({
    success: true,
    count: notifications.length,
    notifications,
  });
};

const markAsRead = async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { isRead: true, readAt: new Date() },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({ success: false, message: "Notification not found" });
  }

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
    notification,
  });
};

const markAllAsRead = async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.user.id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  res.status(200).json({ success: true, updated: result.modifiedCount });
};

const getSmartAlerts = async (req, res) => {
  const alerts = await Notification.find({ userId: req.user.id, type: "smart_alert" })
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: alerts.length, alerts });
};

module.exports = {
  createNotification,
  getNotifications,
  markAsRead,
  markAllAsRead,
  getSmartAlerts,
};
