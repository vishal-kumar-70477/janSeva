const hospitalModel = require("../models/hospital.model")
const jwt = require("jsonwebtoken");
const bcrypt= require("bcryptjs")
const config = require("../config/config");
const counterModel = require("../models/counter.model");
const registaryModel = require("../models/centralRegistry.model");
const registryModel = require("../models/centralRegistry.model");
const { bcryptVerify } = require("hash-wasm");
const {
    createAuthSession,
    isAuthSessionActive,
    revokeAuthSession,
    setRefreshTokenCookie,
    clearRefreshTokenCookie
} = require("../Services/authSession.service");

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

    const refreshToken = jwt.sign({
    id:hospital._id,
    role:"hospital"
},config.JWT_SECRET_KEY,{
    expiresIn:"7d"
});

resizeBy.cookie("refreshToken",refreshToken,{
    httpOnly:true,
    secure:true,
    sameSite:"Strict",
    maxAge:7*24*60*60*1000
});

    return res.status(201).json({
        success:true,
        message:"Hospital Registered Successfully",
        hospitalId,
        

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

    const {accessToken,refreshToken} = await createAuthSession(hospital,"hospital");

    setRefreshTokenCookie(res,refreshToken);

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

async function logoutHospital(req,res){
    try{
        await revokeAuthSession(req.cookies?.refreshToken);
        clearRefreshTokenCookie(res);
        return res.status(200).json({
            success:true,
            message:"Logged out successfully."
        });
    }catch(error){
        console.error("HOSPITAL LOGOUT ERROR:",error);
        clearRefreshTokenCookie(res);
        return res.status(500).json({
            success:false,
            message:"Could not revoke your session. Please try again."
        });
    }
}

async function authenticateHospital(req, res, next){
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
        if(!await isAuthSessionActive(payload)){
            return res.status(401).json({
                success:false,
                message:"Session expired or revoked. Please log in again."
            });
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
        if(!await isAuthSessionActive(payload)){
            clearRefreshTokenCookie(res);
            return res.redirect("/");
        }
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
        clearRefreshTokenCookie(res);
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