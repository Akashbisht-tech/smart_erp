const userModel = require("../models/user.model");
const sessionModel = require("../models/session.model");
const studentModel = require("../models/students.model");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt  = require("jsonwebtoken");







async function registrationController(req, res) {
    const { name, email, password, role, phone } = req.body;

    const user = await userModel.findOne({ email });

    if (user) {
        return res.status(409).json({
            message: "user already exist"
        });
    }

    const newUser = await userModel.create({
        name,
        email,
        password,
        role,
        phone
    });

    res.status(201).json({
        message: "user created",
        user: {
            name: newUser.name,
            email: newUser.email,
            role: newUser.role
        }
    });
}



async function loginController(req, res){
    const {email, password} = req.body; 

    const user =  await userModel.findOne({email});
    if(!user){
        return res.status(404).json({
            message : "user does not exist"
        })
    }

    const isMatch = await bcrypt.compare(password, user.password);

    console.log("Password match:", isMatch); // Debugging line
    console.log(" match:", password); // Debugging line
    console.log("user match:", user.password); // Debugging line

    if(!isMatch){
        return res.status(401).json({
            message : "enter correct email or password"
        })
    }

    const refreshToken = jwt.sign({id : user._id}, process.env.JWT_SECRET, { expiresIn: '7d' });

    const refreshTokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

    const session = await sessionModel.create({
        userid : user._id,
        refreshTokenHash : refreshTokenHash,
    });


    const accessToken = jwt.sign({id : user._id, role : user.role}, process.env.JWT_SECRET, { expiresIn: '15m' });

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: true,      // true in production with HTTPS
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
        message : "user login successfully",
        accessToken
    })


}

async function refreshTokenController(req, res){
    // const refreshToken = req.cookies.refreshToken;
    const refreshToken = req.cookies?.refreshToken;
    if(!refreshToken){
        return res.status(401).json({
            message : "unauthorized"
        })
    }
    let decoded;

    try {
        decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired refresh token"
        });
    }


    const refreshTokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

    const session = await sessionModel.findOne({
            refreshTokenHash,
            revoked : false
        });

    if(!session){
        return res.status(401).json({
            message : "no token found"
        })
    }

    const user = await userModel.findById(decoded.id);

    const accessToken = jwt.sign({
        id : user._id,
        role : user.role
    }, process.env.JWT_SECRET, 
    {
        expiresIn : "15m"
    }
    );

    const newRefreshToken = jwt.sign({
        id : decoded.id,
        // id : user._id,
    }, process.env.JWT_SECRET, 
    {
        expiresIn : "7d"
    }
    );

    const nrefreshTokenHash = crypto
    .createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

    session.refreshTokenHash = nrefreshTokenHash;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: true,      // true in production with HTTPS
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
        message : "access token refreshed successfully", 
        accessToken
    })




}

async function logoutController(req, res){
    const refreshToken = req.cookies.refreshToken;
    if(!refreshToken){
        return res.status(401).json({
            message : "refresh token not found"
        })
    }
    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.findOne({refreshTokenHash, revoked : false});
    if(!session){
        return res.status(401).json({
            message : "refresh token not valid"
        })
    }

    session.revoked = true;
    await session.save();

    res.clearCookie("refreshToken");

    res.status(200).json({
        message : "logout successfully"
    })

}

module.exports = {
    registrationController,
    loginController,
    refreshTokenController,
    logoutController
};