const {randomUUID} = require("crypto");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const sessionModel = require("../models/session.model");

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const LEGACY_COOKIE_PATHS = {
    patient:"/janseva/patient-auth",
    doctor:"/janseva/doctor/auth",
    hospital:"/janseva/hospital/auth"
};

function cookieOptions(path){
    return {
        httpOnly:true,
        secure:process.env.NODE_ENV === "production",
        sameSite:"strict",
        path
    };
}

function setRefreshTokenCookie(res,token){
    for(const path of Object.values(LEGACY_COOKIE_PATHS)){
        res.clearCookie("refreshToken",cookieOptions(path));
    }
    res.cookie("refreshToken",token,{
        ...cookieOptions("/"),
        maxAge:SESSION_DURATION_MS
    });
}

function clearRefreshTokenCookie(res){
    res.clearCookie("refreshToken",cookieOptions("/"));
    for(const path of Object.values(LEGACY_COOKIE_PATHS)){
        res.clearCookie("refreshToken",cookieOptions(path));
    }
}

async function createAuthSession(user,role){
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    await sessionModel.create({
        sessionId,
        userId:user._id,
        role,
        expiresAt
    });

    const tokenPayload = {
        id:String(user._id),
        role,
        sid:sessionId
    };

    return {
        accessToken:jwt.sign(tokenPayload,config.JWT_SECRET_KEY,{expiresIn:"15m"}),
        refreshToken:jwt.sign(tokenPayload,config.JWT_SECRET_KEY,{expiresIn:"7d"})
    };
}

async function isAuthSessionActive(payload){
    if(!payload || typeof payload !== "object" ||
       typeof payload.sid !== "string" || !payload.sid ||
       typeof payload.id !== "string" ||
       !["patient","doctor","hospital"].includes(payload.role)){
        return false;
    }

    const session = await sessionModel.findOne({
        sessionId:payload.sid,
        userId:payload.id,
        role:payload.role,
        revoked:false,
        expiresAt:{$gt:new Date()}
    }).select("_id").lean();

    return Boolean(session);
}

async function revokeAuthSession(token){
    if(typeof token !== "string" || !token) return;

    try{
        const payload = jwt.verify(token,config.JWT_SECRET_KEY,{ignoreExpiration:true});
        if(!payload || typeof payload !== "object" ||
           typeof payload.sid !== "string" ||
           typeof payload.id !== "string" ||
           !["patient","doctor","hospital"].includes(payload.role)){
            return;
        }

        await sessionModel.updateOne(
            {
                sessionId:payload.sid,
                userId:payload.id,
                role:payload.role,
                revoked:false
            },
            {$set:{revoked:true,revokedAt:new Date()}}
        );
    }catch(error){
        if(error.name === "JsonWebTokenError"){
            return;
        }
        throw error;
    }
}

module.exports = {
    createAuthSession,
    isAuthSessionActive,
    revokeAuthSession,
    setRefreshTokenCookie,
    clearRefreshTokenCookie
};
