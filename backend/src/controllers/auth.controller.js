const userModel = require("../models/user.model");
const sessionModel = require("../models/session.model");
const bcrypt = require("bcrypt");
const {
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    hashToken,
    REFRESH_COOKIE,
    refreshCookieOptions,
} = require("../services/token.service");

const ROLES = ["student", "faculty", "admin"];

function clearRefreshCookie(res) {
    const { maxAge, ...opts } = refreshCookieOptions(); // eslint-disable-line no-unused-vars
    res.clearCookie(REFRESH_COOKIE, opts);
}

/**
 * POST /api/auth/register
 * - If the database has no users yet, the first account is created as admin (bootstrap).
 * - Otherwise only a logged-in admin may register accounts, with any role.
 *   (Normal onboarding should use /api/admin/create-student|create-faculty.)
 */
async function registrationController(req, res) {
    const { name, email, password, role, phone } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: "name, email and password are required" });
    }
    if (String(password).length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const isBootstrap = (await userModel.estimatedDocumentCount()) === 0;
    let finalRole;

    if (isBootstrap) {
        finalRole = "admin";
    } else {
        let caller = null;
        const header = req.headers.authorization || "";
        if (header.startsWith("Bearer ")) {
            try { caller = verifyAccessToken(header.slice(7)); } catch { caller = null; }
        }
        if (!caller || caller.role !== "admin") {
            return res.status(403).json({ message: "Registration is closed. Ask an administrator to create your account." });
        }
        finalRole = ROLES.includes(role) ? role : "student";
    }

    const exists = await userModel.findOne({ email: String(email).toLowerCase().trim() });
    if (exists) {
        return res.status(409).json({ message: "user already exist" });
    }

    const newUser = await userModel.create({ name, email, password, role: finalRole, phone });

    res.status(201).json({
        message: isBootstrap ? "first admin account created" : "user created",
        user: { id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role },
    });
}

async function loginController(req, res) {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: "email and password are required" });
    }

    const user = await userModel.findOne({ email: String(email).toLowerCase().trim() });
    // Same response for unknown email and wrong password (no account enumeration).
    const ok = user && (await bcrypt.compare(String(password), user.password));
    if (!ok) {
        return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.isActive === false) {
        return res.status(403).json({ message: "This account has been deactivated" });
    }

    const refreshToken = signRefreshToken(user._id);
    await sessionModel.create({ userid: user._id, refreshTokenHash: hashToken(refreshToken) });

    res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
    res.status(200).json({
        message: "user login successfully",
        accessToken: signAccessToken(user),
    });
}

async function refreshTokenController(req, res) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) {
        return res.status(401).json({ message: "unauthorized" });
    }

    let decoded;
    try {
        decoded = verifyRefreshToken(refreshToken);
    } catch {
        clearRefreshCookie(res);
        return res.status(401).json({ message: "Invalid or expired refresh token" });
    }

    const session = await sessionModel.findOne({ refreshTokenHash: hashToken(refreshToken), revoked: false });
    if (!session) {
        clearRefreshCookie(res);
        return res.status(401).json({ message: "Session not found" });
    }

    const user = await userModel.findById(decoded.id);
    if (!user || user.isActive === false) {
        session.revoked = true;
        await session.save();
        clearRefreshCookie(res);
        return res.status(401).json({ message: "Account no longer available" });
    }

    // Rotate the refresh token
    const newRefreshToken = signRefreshToken(user._id);
    session.refreshTokenHash = hashToken(newRefreshToken);
    await session.save();

    res.cookie(REFRESH_COOKIE, newRefreshToken, refreshCookieOptions());
    res.status(200).json({
        message: "access token refreshed successfully",
        accessToken: signAccessToken(user),
    });
}

async function logoutController(req, res) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (refreshToken) {
        await sessionModel.updateOne(
            { refreshTokenHash: hashToken(refreshToken), revoked: false },
            { revoked: true }
        );
    }
    clearRefreshCookie(res);
    res.status(200).json({ message: "logout successfully" });
}

async function meController(req, res) {
    const user = await userModel.findById(req.user.id).select("-password");
    if (!user) {
        return res.status(404).json({ message: "user not found" });
    }
    res.status(200).json({ user });
}

module.exports = {
    meController,
    registrationController,
    loginController,
    refreshTokenController,
    logoutController,
};
