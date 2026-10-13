const jwt = require("jsonwebtoken")
const config = require("../config/config");
const { validate } = require("../models/medicalHistory.model");
const {isAuthSessionActive} = require("../Services/authSession.service");

async function validateToken(req,res,next){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(401).json({
           success:false,
           message:"Refresh token not found" 
        })
    }

    try{
        const decoded = jwt.verify(refreshToken,config.JWT_SECRET_KEY);
        if(!await isAuthSessionActive(decoded)){
            return res.status(401).json({
                success:false,
                message:"Session expired or revoked. Please log in again."
            });
        }

        req.user = decoded

        next()
    }catch(error){
        return res.status(401).json({
            success:false,
            message:"Token validation failed",
            error
        });
    }
}


module.exports = validateToken