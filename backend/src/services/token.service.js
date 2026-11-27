const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Access and refresh tokens use different secrets AND carry a `type` claim,
// so a refresh token can never be used as an access token (or vice versa).
const ACCESS_SECRET = () => process.env.JWT_SECRET;
const REFRESH_SECRET = () => process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}::refresh`;

function signAccessToken(user) {
    return jwt.sign(
        { id: user._id.toString(), role: user.role, type: "access" },
        ACCESS_SECRET(),
        { expiresIn: "15m" }
    );
}

function signRefreshToken(userId) {
    return jwt.sign(
        { id: userId.toString(), type: "refresh", jti: crypto.randomUUID() },
        REFRESH_SECRET(),
        { expiresIn: "7d" }
    );
}

function verifyAccessToken(token) {
    const decoded = jwt.verify(token, ACCESS_SECRET());
    if (decoded.type !== "access") throw new Error("wrong token type");
    return decoded;
}

function verifyRefreshToken(token) {
    const decoded = jwt.verify(token, REFRESH_SECRET());
    if (decoded.type !== "refresh") throw new Error("wrong token type");
    return decoded;
}

function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

const REFRESH_COOKIE = "refreshToken";

function refreshCookieOptions() {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true",
        sameSite: "strict",
        path: "/api/auth",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    };
}

module.exports = {
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    hashToken,
    REFRESH_COOKIE,
    refreshCookieOptions,
};
