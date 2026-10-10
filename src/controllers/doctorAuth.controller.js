
const doctorModel = require("../models/doctor.model")
const hospitalModel = require("../models/hospital.model")
const config = require("../config/config") 
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")



async function doctorRegister(req,res){
    const {
        fullName,email,phone,gender,dateOfBirth,password,registrationNumber,
        qualification,specialization,department,experienceYears,hospitalId,
        availability,emergencyAvailable,consultationFee
    } = req.body

    const normalizedFullName = String(fullName || "").trim()
    const normalizedEmail = String(email || "").trim().toLowerCase()
    const normalizedPhone = String(phone || "").trim()
    const normalizedRegistrationNumber = String(registrationNumber || "").trim()
    const normalizedQualifications = Array.isArray(qualification)
        ? qualification.map(value => String(value).trim()).filter(Boolean)
        : []
    const normalizedSpecialization = String(specialization || "").trim()
    const normalizedDepartment = String(department || "").trim()
    const normalizedHospitalId = String(hospitalId || "").trim()

    if(!normalizedFullName || !normalizedEmail || !normalizedPhone || !password ||
       !normalizedRegistrationNumber || !normalizedQualifications.length ||
       !normalizedSpecialization || !normalizedDepartment || !normalizedHospitalId){
        return res.status(400).json({
            success:false,
            message:"Please fill all mandatory doctor and hospital fields"
        })
    }

    const existingDoctor = await doctorModel.findOne({
        $or:[
            {email:normalizedEmail},
            {phone:normalizedPhone},
            {registrationNumber:normalizedRegistrationNumber}
        ]
    });

    if(existingDoctor){
        return res.status(409).json({
            success:false,
            message:"A doctor with this email, mobile number, or registration number already exists"
        })
    }

    const hospital = await hospitalModel.findOne({
        hospitalId:normalizedHospitalId
    });
    if(!hospital){
        return res.status(404).json({
            success:false,
            message:"Registered hospital not found. Check the Hospital ID and try again."
        })
    }

    const hashPassword = await bcrypt.hash(password,10)

    const doctor = await doctorModel.create({
        fullName:normalizedFullName,
        email:normalizedEmail,
        phone:normalizedPhone,
        gender,
        dateOfBirth,
        password:hashPassword,
        registrationNumber:normalizedRegistrationNumber,
        qualification:normalizedQualifications,
        specialization:normalizedSpecialization,
        department:normalizedDepartment,
        experienceYears,
        hospital:hospital._id,
        availability,
        emergencyAvailable,
        consultationFee

    });

    const refreshToken = jwt.sign({
        id:doctor._id,
        role:doctor.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:process.env.NODE_ENV === "production",
        sameSite:"strict",
        maxAge:7*24*60*60*1000
    })

    return res.status(201).json({
        success:true,
        message:"Doctor registered successfully",
        doctor:{id:doctor._id, fullName:doctor.fullName, role:doctor.role}
    });
}



async function doctorLogin(req,res){
    const identifiers = String(req.body.identifiers || "").trim()
    const password = String(req.body.password || "")

    if(!identifiers){
        return res.status(400).json({
            success:false,
            message:"Registration number, email, or mobile number is required"
        });
    }
    else if(!password){
        return res.status(400).json({
            success:false,
            message:"Password is required"
        })
    }

    const doctor = await doctorModel.findOne({
        $or:[
            {email:identifiers.toLowerCase()},
            {phone:identifiers},
            {registrationNumber:identifiers}
        ]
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

    const refreshToken = jwt.sign({
        id:doctor._id,
        role:doctor.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:process.env.NODE_ENV === "production",
        sameSite:"strict",
        maxAge:7*24*60*60*1000
    });

    return res.status(200).json({
        success:true,
        message:"Doctor logged in successfully",
        doctor:{id:doctor._id, fullName:doctor.fullName, role:doctor.role}
    })

}

async function renderDoctorDashboard(req,res){
    const {refreshToken} = req.cookies;
    if(!refreshToken){
        return res.redirect("/");
    }

    let payload;
    try{
        payload = jwt.verify(refreshToken,config.JWT_SECRET_KEY);
    }catch(error){
        res.clearCookie("refreshToken");
        return res.redirect("/");
    }

    if(!payload || typeof payload !== "object" || payload.role !== "doctor"){
        res.clearCookie("refreshToken");
        return res.redirect("/");
    }

    const doctor = await doctorModel.findById(payload.id)
        .select("-password")
        .populate("hospital","hospitalName hospitalId")
        .lean();
    if(!doctor){
        res.clearCookie("refreshToken");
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
        workStart:availability[0]?.startTime || "",
        workEnd:availability[0]?.endTime || "",
        days:availability.map(item => weekdays[item.day]),
        emergency:doctor.emergencyAvailable,
        status:"Available"
    };

    return res.render("doctor/doctorDash",{doctorProfile:profile});
}



module.exports = {doctorRegister,doctorLogin,renderDoctorDashboard}