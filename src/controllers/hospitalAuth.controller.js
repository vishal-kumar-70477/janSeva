const hospitalModel = require("../models/hospital.model")
const jwt = require("jsonwebtoken");
const bcrypt= require("bcryptjs")
const config = require("../config/config");
const counterModel = require("../models/counter.model");
const registaryModel = require("../models/centralRegistry.model");
const registryModel = require("../models/centralRegistry.model");
const { bcryptVerify } = require("hash-wasm");

// hospital register api
async function registerHospital(req,res){
    const {password,hospitalName,registrationNo,address,ownership,contacts,emergencyServices,departments,ambulanceService} = req.body;

    if(!password || !hospitalName || !registrationNo || !address || !ownership || !contacts || !emergencyServices || !departments){
        return res.status(400).json({
            success:false,
            message:"Please fill all mandatory fields"
        });
    }

  const isHospitalExist = await hospitalModel.findOne({
    registrationNo
  })

    if(isHospitalExist){
        return res.status(409).json({
            success:false,
            message:"Hospital already registered"
        });
    }

    const hashPassword = await bcrypt.hash(password,10)

    const counter = await counterModel.findOneAndUpdate({_id:"hospital"},
            {$inc:{sequence:1}},{
                new:true,
                upsert:true
            }
    );
    const hospitalId = `HOS${new Date().getFullYear()}${String(counter.sequence).padStart(4,"0")}`;
    const hospital = await hospitalModel.create({
        hospitalId,
        password:hashPassword,
        hospitalName,
        registrationNo,
        address,
        ownership,
        contacts,
        emergencyServices,
        departments,
        ambulanceService

    });

    // access token
    const accessToken = jwt.sign({
        id:hospital._id,
        role:hospital.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"15m"
    });

    // refresh token
    const refreshToken = jwt.sign({
        id:hospital._id,
        role:hospital.role

    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure: process.env.NODE_ENV === "production",
        sameSite:"strict",
        maxAge:7*24*60*60*1000
    });

    return res.status(201).json({
        success:true,
        message:"Hospital Registered Successfully",
        hospitalId,
        accessToken

    });








}

// hospital login api
async function loginHospital(req,res){
    const {hospitalId, idOrEmail, email, password} = req.body;
    const rawLookupValue = String(hospitalId || idOrEmail || email || "").trim();

    if(!rawLookupValue || !password){
        return res.status(400).json({
            success:false,
            message:"Hospital ID/email and password are required"
        });
    }

    const lookupValue = rawLookupValue.toLowerCase();
    const emailCandidates = [lookupValue, rawLookupValue];
    const hospital = await hospitalModel.findOne({
        $or: [
            { hospitalId: rawLookupValue },
            { 'contacts.email': { $in: emailCandidates } }
        ]
    });

    if(!hospital){
        return res.status(401).json({
            success:false,
            message:"Hospital not found"
        });
    }

    const isPasswordValid = await bcrypt.compare(password, hospital.password)

    if(!isPasswordValid){
        return res.status(401).json({
            success:false,
            message:"Incorrect Password"
        })
    }

    // access token
    const accessToken = jwt.sign({
        id:hospital._id,
        role:hospital.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"15m"
    });

    // refreshToken
    const refreshToken = jwt.sign({
        id:hospital._id,
        role:hospital.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure: process.env.NODE_ENV === "production",
        sameSite:"strict",
        maxAge:7*24*60*60*1000
    });

    return res.status(200).json({
        success:true,
        message:"LoggedIn successfully",
        accessToken,
        hospital:{
            id:hospital._id,
            hospitalId:hospital.hospitalId,
            hospitalName:hospital.hospitalName,
            role:hospital.role
        }
    })
}

function logoutHospital(req,res){
    res.clearCookie("refreshToken",{
        httpOnly:true,
        secure:process.env.NODE_ENV === "production",
        sameSite:"strict",
        path:"/"
    });
    return res.status(200).json({
        success:true,
        message:"Logged out successfully."
    });
}

function authenticateHospital(req, res, next){
    const authorization = req.get("Authorization") || "";
    const [scheme, token] = authorization.split(" ");
    const authToken = scheme === "Bearer" && token ? token : req.cookies?.refreshToken;

    if(!authToken){
        return res.status(401).json({success:false, message:"Authentication required"});
    }

    try{
        const payload = jwt.verify(authToken, config.JWT_SECRET_KEY);
        if(payload.role !== "hospital"){
            return res.status(403).json({success:false, message:"Hospital access required"});
        }
        req.hospitalId = payload.id;
        return next();
    }catch(error){
        return res.status(401).json({success:false, message:"Invalid or expired token"});
    }
}

async function getHospitalProfile(req,res){
    const hospital = await hospitalModel.findById(req.hospitalId).select("-password").lean();

    if(!hospital){
        return res.status(404).json({success:false, message:"Hospital not found"});
    }

    return res.json({success:true, hospital});
}

async function renderHospitalDashboard(req,res){
    const {refreshToken} = req.cookies;

    if(!refreshToken){
        return res.redirect("/");
    }

    try{
        const payload = jwt.verify(refreshToken, config.JWT_SECRET_KEY);
        const hospital = await hospitalModel.findById(payload.id).lean();

        if(!hospital || hospital.role !== "hospital"){
            return res.redirect("/");
        }

        return res.render("hospital/hospitalDash", {
            hospital,
            hospitalName: hospital.hospitalName,
            hospitalId: hospital.hospitalId
        });
    }catch(error){
        res.clearCookie("refreshToken");
        return res.redirect("/");
    }
}

module.exports = {
    registerHospital,
    loginHospital,
    logoutHospital,
    authenticateHospital,
    getHospitalProfile,
    renderHospitalDashboard
};