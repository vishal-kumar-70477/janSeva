const hospitalModel = require("../models/doctor.model")
const doctorModel = require("../models/doctor.model")
const config = require("../config/config") 
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const { uploadFile } = require("../Services/storage.service")
const {
    createAuthSession,
    isAuthSessionActive,
    revokeAuthSession,
    setRefreshTokenCookie,
    clearRefreshTokenCookie
} = require("../Services/authSession.service")



async function doctorRegister(req,res){
    const decoded = req.user
    const {fullName,email,phone,gender,dateOfBirth,password,registrationNumber,qualification,specialization,department,experienceYears,hospital,availability,emergencyAvailable,consultationFee} = req.body


    const isDoctorExist = await doctorModel.findOne({
        email
    });

    if(!isDoctorExist){
        return res.status(409).json({
            success:false,
            message:"Doctor already exist"
        })
    }
    const hashPassword = await bcrypt.hash(password,10)

    const doctor = await doctorModel.insertOne({
        fullName,
        email,
        phone,
        gender,
        dateOfBirth,
        password:hashPassword,
        registrationNumber,
        qualification,
        specialization,
        department,
        experienceYears,
        hospital,
        availability,
        emergencyAvailable,
        consultationFee,
        hospitalId:decoded.id

    });

    const {refreshToken} = await createAuthSession(doctor,"doctor");

    setRefreshTokenCookie(res,refreshToken);

    
    const counter = await counterModel.findOneAndUpdate({_id:"doctor"},
        {$inc:{sequence:1}},{
            new:true,
            upsert:true
        }
    );
    const doctorId = `DOC${new Date().getFullYear()}${String(counter.sequence).padStart(6,"0")}`;
  
    doctor.doctorId = doctorId;
    
    await doctor.save();

    return res.status(201).json({
        success:true,
        message:"Doctor register successfully",
        doctorId
    });




}


async function doctorLogin(req,res){
    const {identifiers,password} = req.body

    const loginIdentifier = typeof identifiers === "string" ? identifiers.trim() : "";
    if(!loginIdentifier){
        return res.status(400).json({
            success:false,
            message:"Email or mobile no is required"
        });
    }
    else if(!password){
        return res.status(400).json({
            success:false,
            message:"Password is required"
        })
    }

    const identifierDigits = loginIdentifier.replace(/\D/g,"");
    const identifierAlternatives = [
        {doctorId:loginIdentifier.toUpperCase()},
        {registrationNumber:loginIdentifier},
        {email:loginIdentifier.toLowerCase()},
        {phone:loginIdentifier}
    ];
    if(identifierDigits.length >= 10){
        const phoneDigits = identifierDigits.length === 12 && identifierDigits.startsWith("91")
            ? identifierDigits.slice(2)
            : identifierDigits;
        if(phoneDigits.length === 10){
            const phonePattern = phoneDigits.split("").join("\\D*");
            identifierAlternatives.push({
                phone:new RegExp(`^\\D*(?:91\\D*)?${phonePattern}\\D*$`)
            });
        }
    }

    const doctor = await doctorModel.findOne({
        $or:identifierAlternatives
    });

    if(!doctor){
        return res.status(404).json({
            success:false,
            message:"Doctor not found"
        });
    }

    const isPasswordValid = await bcrypt.compare(password,doctor.password);

    if(!isPasswordValid){
        return res.status(401).json({
            success:false,
            message:"Incorrect Password"
        });
    }

    const {refreshToken} = await createAuthSession(doctor,"doctor");

    setRefreshTokenCookie(res,refreshToken);

    return res.status(200).json({
        success:true,
        message:"Doctor logged in successfully"
    })

}

async function doctorLogout(req,res){
    try{
        await revokeAuthSession(req.cookies?.refreshToken);
        clearRefreshTokenCookie(res);
        return res.status(200).json({
            success:true,
            message:"Logged out successfully."
        });
    }catch(error){
        console.error("DOCTOR LOGOUT ERROR:",error);
        clearRefreshTokenCookie(res);
        return res.status(500).json({
            success:false,
            message:"Could not revoke your session. Please try again."
        });
    }
}


async function renderDoctorDashboard(req,res){
    const {refreshToken} = req.cookies;
    if(!refreshToken){
        return res.redirect("/");
    }

    let payload;
    try{
        payload = jwt.verify(refreshToken,config.JWT_SECRET_KEY);
        if(!await isAuthSessionActive(payload)){
            clearRefreshTokenCookie(res);
            return res.redirect("/");
        }
    }catch(error){
        clearRefreshTokenCookie(res);
        return res.redirect("/");
    }

    if(!payload || typeof payload !== "object" || payload.role !== "doctor"){
        clearRefreshTokenCookie(res);
        return res.redirect("/");
    }

    const doctor = await doctorModel.findById(payload.id)
        .select("-password")
        .populate("hospital","hospitalName hospitalId")
        .lean();
    if(!doctor){
        clearRefreshTokenCookie(res);
        return res.redirect("/");
    }

    const availability = Array.isArray(doctor.availability) ? doctor.availability : [];
    const qualifications = Array.isArray(doctor.qualification) ? doctor.qualification : [];
    const weekdays = {
        Monday:"Mon", Tuesday:"Tue", Wednesday:"Wed", Thursday:"Thu",
        Friday:"Fri", Saturday:"Sat", Sunday:"Sun"
    };
    const profile = {
        name:doctor.fullName,
        specialization:doctor.specialization,
        department:doctor.department,
        hospital:doctor.hospital?.hospitalName || "Not assigned",
        regNo:doctor.registrationNumber,
        qualifications:qualifications.join(", "),
        experience:doctor.experienceYears,
        phone:doctor.phone,
        email:doctor.email,
        profileImage:doctor.profileImage || "",
        workStart:availability[0]?.startTime || "",
        workEnd:availability[0]?.endTime || "",
        days:availability.map(item => weekdays[item.day]),
        emergency:doctor.emergencyAvailable,
        status:"Available"
    };

    return res.render("doctor/doctorDash",{doctorProfile:profile});
}

async function uploadProfilePhoto(req,res){
    if(!req.file){
        return res.status(400).json({
            success:false,
            message:"Please select a photo."
        });
    }

    if(req.file.size > 2 * 1024 * 1024){
        return res.status(400).json({
            success:false,
            message:"Photo must be 2MB or smaller."
        });
    }

    const allowedTypes = ["image/jpeg","image/png","image/webp"];
    if(!allowedTypes.includes(req.file.mimetype)){
        return res.status(400).json({
            success:false,
            message:"Only JPG, PNG and WebP images are allowed."
        });
    }

    try{
        const uploadedPhoto = await uploadFile(req.file);
        if(!uploadedPhoto.url){
            throw new Error("Photo storage did not return a URL.");
        }

        const doctor = await doctorModel.findByIdAndUpdate(
            req.user.id,
            {$set:{profileImage:uploadedPhoto.url}},
            {new:true}
        ).select("_id profileImage");

        if(!doctor){
            return res.status(404).json({
                success:false,
                message:"Doctor not found."
            });
        }

        return res.status(200).json({
            success:true,
            message:"Profile photo uploaded successfully.",
            profileImageUrl:doctor.profileImage
        });
    }catch(error){
        console.error("DOCTOR PHOTO UPLOAD ERROR:",error);
        return res.status(500).json({
            success:false,
            message:"Could not upload photo."
        });
    }
}


module.exports = {doctorRegister,doctorLogin,doctorLogout,renderDoctorDashboard,uploadProfilePhoto}