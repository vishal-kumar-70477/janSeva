const doctorModel = require("../models/doctor.model")
const counterModel = require("../models/counter.model")
const bcrypt = require("bcryptjs")
const mongoose = require("mongoose")
const {uploadFile} = require("../Services/storage.service")

async function getDoctors(req,res){
    const doctors = await doctorModel.find({hospital:req.hospitalId})
        .select("-password")
        .sort({createdAt:-1})
        .lean();
    return res.status(200).json({
        success:true,
        doctors
    });
}

async function createDoctor(req,res){
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const {
        fullName,
        email,
        phone,
        password,
        confirmPassword,
        registrationNumber,
        qualification,
        specialization,
        department,
        experienceYears,
        availability,
        emergencyAvailable,
        status
    } = body;

    const normalizedFullName = typeof fullName === "string" ? fullName.trim() : "";
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const normalizedPhone = typeof phone === "string" ? phone.trim() : "";
    const normalizedRegistrationNumber = typeof registrationNumber === "string"
        ? registrationNumber.trim()
        : "";
    const normalizedSpecialization = typeof specialization === "string"
        ? specialization.trim()
        : "";
    const normalizedDepartment = typeof department === "string" ? department.trim() : "";
    const normalizedQualifications = Array.isArray(qualification)
        ? qualification.map(value => String(value).trim()).filter(Boolean)
        : [];

    if(!normalizedFullName || !normalizedEmail || !normalizedPhone ||
       !normalizedRegistrationNumber || !normalizedSpecialization ||
       !normalizedDepartment || !normalizedQualifications.length ||
       typeof password !== "string" || typeof confirmPassword !== "string" ||
       typeof experienceYears !== "number" || !Number.isFinite(experienceYears)){
        return res.status(400).json({
            success:false,
            message:"Please fill all mandatory doctor fields"
        });
    }

    if(password.length < 8 || Buffer.byteLength(password,"utf8") > 72){
        return res.status(400).json({
            success:false,
            message:"Password must be at least 8 characters and no more than 72 UTF-8 bytes"
        });
    }

    if(password !== confirmPassword){
        return res.status(400).json({
            success:false,
            message:"Password and confirm password do not match"
        });
    }

    if(experienceYears < 0 || experienceYears > 60){
        return res.status(400).json({
            success:false,
            message:"Years of experience must be between 0 and 60"
        });
    }

    if(!Array.isArray(availability) || availability.length === 0){
        return res.status(400).json({
            success:false,
            message:"Select at least one available day"
        });
    }

    if(!["Active","Inactive"].includes(status)){
        return res.status(400).json({
            success:false,
            message:"Please select a valid doctor status"
        });
    }

    const existingDoctor = await doctorModel.findOne({
        $or:[
            {email:normalizedEmail},
            {registrationNumber:normalizedRegistrationNumber}
        ]
    }).select("_id");

    if(existingDoctor){
        return res.status(409).json({
            success:false,
            message:"A doctor with this email or registration number already exists"
        });
    }

    try{
        const counter = await counterModel.findOneAndUpdate(
            {_id:"doctor"},
            {$inc:{sequence:1}},
            {new:true,upsert:true}
        );
        const doctorId = `DOC${new Date().getFullYear()}${String(counter.sequence).padStart(6,"0")}`;
        const hashedPassword = await bcrypt.hash(password,10);
        const doctorRecord = await doctorModel.create({
            doctorId,
            fullName:normalizedFullName,
            email:normalizedEmail,
            phone:normalizedPhone,
            password:hashedPassword,
            registrationNumber:normalizedRegistrationNumber,
            qualification:normalizedQualifications,
            specialization:normalizedSpecialization,
            department:normalizedDepartment,
            experienceYears,
            hospital:req.hospitalId,
            availability,
            emergencyAvailable:emergencyAvailable === true,
            status
        });
        const doctor = doctorRecord.toObject();
        delete doctor.password;

        return res.status(201).json({
            success:true,
            message:"Doctor added successfully",
            doctorId,
            doctor
        });
    }catch(error){
        if(error && error.code === 11000){
            return res.status(409).json({
                success:false,
                message:"A doctor with this email or registration number already exists"
            });
        }
        if(error && error.name === "ValidationError"){
            return res.status(400).json({
                success:false,
                message:error.message
            });
        }
        throw error;
    }
}

async function updateDoctor(req,res){
    let body;
    try{
        body = JSON.parse(req.body.doctorData || "");
    }catch(error){
        return res.status(400).json({
            success:false,
            message:"Invalid doctor update data."
        });
    }
    if(!body || typeof body !== "object" || Array.isArray(body)){
        return res.status(400).json({
            success:false,
            message:"Invalid doctor update data."
        });
    }

    const {
        fullName,
        email,
        phone,
        qualification,
        specialization,
        department,
        experienceYears,
        availability,
        emergencyAvailable,
        status
    } = body;
    const normalizedFullName = typeof fullName === "string" ? fullName.trim() : "";
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const normalizedPhone = typeof phone === "string" ? phone.trim() : "";
    const normalizedQualifications = Array.isArray(qualification)
        ? qualification.map(value => String(value).trim()).filter(Boolean)
        : [];
    const normalizedSpecialization = typeof specialization === "string"
        ? specialization.trim()
        : "";
    const normalizedDepartment = typeof department === "string" ? department.trim() : "";
    const normalizedExperience = Number(experienceYears);
    const validDays = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

    if(!normalizedFullName || !normalizedEmail || !normalizedPhone ||
       !normalizedQualifications.length || !normalizedSpecialization ||
       !normalizedDepartment || !Number.isFinite(normalizedExperience) ||
       normalizedExperience < 0 || normalizedExperience > 60 ||
       !Array.isArray(availability) || availability.length === 0 ||
       availability.some(item => !item || typeof item !== "object" ||
           !validDays.includes(item.day) ||
           typeof item.startTime !== "string" || !item.startTime.trim() ||
           typeof item.endTime !== "string" || !item.endTime.trim()) ||
       !["Active","Inactive"].includes(status)){
        return res.status(400).json({
            success:false,
            message:"Please provide valid doctor details and at least one available day."
        });
    }

    if(req.file && !["image/jpeg","image/png","image/webp"].includes(req.file.mimetype)){
        return res.status(400).json({
            success:false,
            message:"Only JPG, PNG and WebP images are allowed."
        });
    }

    const doctorId = String(req.params.doctorId || "").trim();
    const doctorIdentifiers = [
        {registrationNumber:doctorId},
        {doctorId}
    ];
    if(mongoose.Types.ObjectId.isValid(doctorId)){
        doctorIdentifiers.push({_id:doctorId});
    }

    try{
        const update = {
            fullName:normalizedFullName,
            email:normalizedEmail,
            phone:normalizedPhone,
            qualification:normalizedQualifications,
            specialization:normalizedSpecialization,
            department:normalizedDepartment,
            experienceYears:normalizedExperience,
            availability,
            emergencyAvailable:emergencyAvailable === true,
            status
        };

        if(req.file){
            const uploadedPhoto = await uploadFile(req.file);
            if(!uploadedPhoto.url){
                throw new Error("Photo storage did not return a URL.");
            }
            update.profileImage = uploadedPhoto.url;
        }else if(req.body.photoRemoved === "true"){
            update.profileImage = "";
        }

        const doctor = await doctorModel.findOneAndUpdate(
            {hospital:req.hospitalId,$or:doctorIdentifiers},
            {$set:update},
            {new:true,runValidators:true}
        ).select("-password").lean();

        if(!doctor){
            return res.status(404).json({
                success:false,
                message:"Doctor not found in this hospital."
            });
        }

        return res.status(200).json({
            success:true,
            message:"Doctor updated successfully.",
            doctor
        });
    }catch(error){
        if(error && error.code === 11000){
            return res.status(409).json({
                success:false,
                message:"A doctor with this email or registration number already exists."
            });
        }
        if(error && error.name === "ValidationError"){
            return res.status(400).json({
                success:false,
                message:error.message
            });
        }
        console.error("UPDATE DOCTOR ERROR:",error);
        return res.status(500).json({
            success:false,
            message:"Could not update doctor."
        });
    }
}

module.exports = {getDoctors,createDoctor,updateDoctor};