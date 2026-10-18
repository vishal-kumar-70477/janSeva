const patientModel = require("../models/patient.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const config = require("../config/config");
const counterModel = require("../models/counter.model");
const registryModel = require("../models/centralRegistry.model");
const {uploadFile} = require("../Services/storage.service");
const {
    createAuthSession,
    isAuthSessionActive,
    revokeAuthSession,
    setRefreshTokenCookie,
    clearRefreshTokenCookie
} = require("../Services/authSession.service");

//login
async function login(req,res){
    const rawIdentifier = req.body?.identifier ?? req.body?.email ?? req.body?.mobNo ?? req.body?.mobile;
    const identifier = typeof rawIdentifier === "string" ? rawIdentifier.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if(!identifier || !password){
        return res.status(400).json({
            success:false,
            message:"Email/mobile and password are required"
        });
    }

    const patient = await patientModel.findOne({
        $or:[{email:identifier.toLowerCase()},{mobNo:identifier}]
    });

    if(!patient){
        return res.status(401).json({
            success:false,
            message:"Invalid email/mobile or password"
        });
    }

    const isPasswordValid = await bcrypt.compare(password,patient.password);

    if(!isPasswordValid){
        return res.status(401).json({
            success:false,
            message:"Invalid email/mobile or password"
        });
    }

    const {refreshToken} = await createAuthSession(patient,"patient");
    setRefreshTokenCookie(res,refreshToken);

    return res.status(200).json({
        success:true,
        message:"Logged in successfully"
    });
}

async function logout(req,res){
    try{
        await revokeAuthSession(req.cookies?.refreshToken);
        clearRefreshTokenCookie(res);
        return res.status(200).json({
            success:true,
            message:"Logged out successfully."
        });
    }catch(error){
        console.error("PATIENT LOGOUT ERROR:",error);
        clearRefreshTokenCookie(res);
        return res.status(500).json({
            success:false,
            message:"Could not revoke your session. Please try again."
        });
    }
}

async function renderPatientDashboard(req, res){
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
        const patient = await patientModel.findById(payload.id).lean();

        if(!patient || patient.role !== "patient"){
            return res.redirect("/");
        }

        const birthDate = new Date(patient.dateOfBirth);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear() -
            ((today.getMonth() < birthDate.getMonth() ||
              (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) ? 1 : 0);
        const hasProfileValue = value =>
            value != null && String(value).trim() !== "" && String(value).trim() !== "Not added";
        const profileParts = [
            {weight: 20, complete: [patient.fullName, patient.dateOfBirth, patient.gender, patient.mobNo, patient.email].every(hasProfileValue)},
            {weight: 20, complete: [patient.address?.street, patient.address?.city, patient.address?.state, patient.address?.pincode].every(hasProfileValue)},
            {weight: 15, complete: hasProfileValue(patient.bloodGroup)},
            {weight: 20, complete: [patient.emergencyContact?.fullName, patient.emergencyContact?.relationship, patient.emergencyContact?.mobNo].every(hasProfileValue)},
            {weight: 10, complete: hasProfileValue(patient.medicalConditions)},
            {weight: 5, complete: hasProfileValue(patient.allergies)},
            {weight: 5, complete: hasProfileValue(patient.medications)}
        ];
        const totalWeight = profileParts.reduce((sum, part) => sum + part.weight, 0);
        const completedWeight = profileParts.reduce((sum, part) => sum + (part.complete ? part.weight : 0), 0);
        const profileCompletion = Math.round(completedWeight / totalWeight * 100);

        return res.render("patient/patientDash", {patient, age, profileCompletion});
    }catch(error){
        clearRefreshTokenCookie(res);
        return res.redirect("/");
    }
}

// register patient
async function registerPatient(req,res){
    
    const {fullName,gender,dateOfBirth,mobNo,email,password,address,emergencyContact,bloodGroup,allergies,medicalHistory,medications,additionalInfo} = req.body;

    const profilePhoto = req.file;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedMobNo = String(mobNo || "").trim();

    if(!fullName || !gender || !dateOfBirth || !normalizedMobNo || !normalizedEmail || !password || !address || !emergencyContact){
        return res.status(400).json({
            success:false,
            message:"Please fill mandatory fields"
        });
    }

    const isPatientExist = await patientModel.findOne({$or:[{email:normalizedEmail},{mobNo:normalizedMobNo}]});

    if(isPatientExist){
        return res.status(409).json({
            success:false,
            message:"Patient already exist"
        })
    }

    const hashPassword = await bcrypt.hash(password, 12);

    const profilePhotoUrl = profilePhoto ? (await uploadFile(profilePhoto)).url : undefined;

    
    const patient = await patientModel.create({
        fullName,
        gender,
        dateOfBirth,
        mobNo:normalizedMobNo,
        email:normalizedEmail,
        password:hashPassword,
        address,
        emergencyContact,
        bloodGroup,
        allergies,
        medicalConditions:medicalHistory,
        medications,
        additionalInfo,
        ...(profilePhotoUrl ? {profilePhotoUrl} : {})
    });

    // access token 
    const counter = await counterModel.findOneAndUpdate({_id:"patient"},
        {$inc:{sequence:1}},{
            new:true,
            upsert:true
        }
    );
    const patientId = `PAT${new Date().getFullYear()}${String(counter.sequence).padStart(6,"0")}`;

    patient.patientId = patientId;
    await patient.save();

    const {accessToken,refreshToken} = await createAuthSession(patient,"patient");

    setRefreshTokenCookie(res,refreshToken);

    await registryModel.create({
        patientId:patient.patientId
    });
    
    return res.status(201).json({
        success:true,
        message:"Patient registered successfully",
        PatiendID:patientId,
        accessToken
    });




}
// otp verification 

async function otpVerification(req,res){
    const mobileNo = req.mobileNo;
    const user = await buyerModel.findOne({
        mobileNo
    })
    const generateOtp = ()=>{
        return Math.floor(100000 + Math.random() * 900000)
    }
    const otp = String(generateOtp());
    const otpDoc = await otpModel.create({
        mobileNo,
        otp,
    })

}

async function authenticatePatient(req, res, next) {
    const authorization = req.get("Authorization") || "";

    const [scheme, token] = authorization.split(" ");

    const authToken =
        scheme === "Bearer" && token
            ? token
            : req.cookies?.refreshToken;

    if (!authToken) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    try {
        const payload = jwt.verify(
            authToken,
            config.JWT_SECRET_KEY
        );

        if(!await isAuthSessionActive(payload)){
            return res.status(401).json({
                success:false,
                message:"Session expired or revoked. Please log in again."
            });
        }

        if (payload.role && payload.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Patient access required"
            });
        }

        req.patientId = payload.id;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
}







module.exports = {
    registerPatient,
    login,
    logout,
    renderPatientDashboard,
    authenticatePatient
};