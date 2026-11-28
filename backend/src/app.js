const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");
const fs = require("fs");
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const app = express();

app.disable("x-powered-by");
// Behind a hosting proxy (Render, Railway…) so req.ip is the real client IP for rate limiting.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// Basic security headers (no extra dependency)
app.use((req, res, next) => {
    res.set({
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "same-origin",
    });
    next();
});

const authRouter = require("./routers/auth.route");
const studentRouter = require("./routers/student.route");
const facultyRouter = require("./routers/faculty.route");
const adminRouter = require("./routers/admin.route");
const attendanceRouter = require("./routers/attendence.route");
const marksRouter = require("./routers/marks.route");
const assignmentRouter = require("./routers/assignment.router");
const timetableRouter = require("./routers/timetable.router");
const noticeRouter = require("./routers/notice.route");
const notificationRouter = require("./routers/notification.router");
const analyticsRoutes = require("./routers/analytics.router");
const aiRoutes = require("./routers/ai.routes");

// Uploaded files: served as downloads so uploaded content can't run as a page on our origin.
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"), {
        setHeaders: (res) => {
            res.set("Content-Disposition", "attachment");
            res.set("Content-Security-Policy", "default-src 'none'; sandbox");
        },
    })
);

app.get("/api/health", (req, res) => res.json({ ok: true }));

/** register, login, refresh, logout, me */
app.use("/api/auth", authRouter);

/** profile, dashboard, academic data */
app.use("/api/student", studentRouter);

/** profile, assigned subjects, roster */
app.use("/api/faculty", facultyRouter);

/** users, departments, subjects, management */
app.use("/api/admin", adminRouter);

/** mark, student attendance, percentage */
app.use("/api/attendance", attendanceRouter);

/** create, update, student marks, performance */
app.use("/api/marks", marksRouter);

/** create, list, submit, status */
app.use("/api/assignments", assignmentRouter);

/** create, update, student/faculty timetable */
app.use("/api/timetable", timetableRouter);

/** create, list, publish */
app.use("/api/notice", noticeRouter);

/** list, read, smart alerts */
app.use("/api/notification", notificationRouter);

/** attendance, marks, risk analysis */
app.use("/api/analytics", analyticsRoutes);

/** AI assistant */
app.use("/api/ai", aiRoutes);

app.use("/api", notFound);

// Production: serve the built React app from the same origin (one deployment, no CORS,
// refresh cookie stays first-party). Any non-API route returns index.html for client-side routing.
const FRONTEND_DIST = path.join(__dirname, "../../frontend/dist");
if (fs.existsSync(path.join(FRONTEND_DIST, "index.html"))) {
    app.use(express.static(FRONTEND_DIST, { maxAge: "1h", index: false }));
    app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
        res.sendFile(path.join(FRONTEND_DIST, "index.html"));
    });
}

app.use(errorHandler);

module.exports = app;
