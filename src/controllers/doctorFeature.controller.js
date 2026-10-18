const {Readable} = require("stream");
const {pipeline} = require("stream/promises");
const doctorModel = require("../models/doctor.model");
const counterModel = require("../models/counter.model")
const bcrypt = require("bcryptjs")
const mongoose = require("mongoose")
const emergencyModel = require("../models/emergency.model")
const assignModel = require("../models/assign.model")
const doctorEmergencyModel = require("../models/doctorEmergency.model")
const patientModel = require("../models/patient.model")
const medicalHistoryModel = require("../models/medicalHistory.model")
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

function patientAge(dateOfBirth){
    if(!dateOfBirth) return null;
    const birthDate = new Date(dateOfBirth);
    if(Number.isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if(monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())){
        age -= 1;
    }
    return age;
}

function normalizeAssignment(assignment){
    if(!assignment) return null;
    return {
        caseId:assignment.caseId,
        doctorId:String(assignment.doctorId),
        doctorDetails:assignment.doctorDetails,
        assignmentDate:assignment.assignmentDate,
        status:assignment.status || "Doctor Assigned",
        confirmedAt:assignment.confirmedAt || null,
        acceptedAt:assignment.acceptedAt || null,
        declinedAt:assignment.declinedAt || null,
        completedAt:assignment.completedAt || null,
        assignedAt:assignment.createdAt || null
    };
}

function normalizeDoctorEmergency(record){
    if(!record) return null;
    return {
        caseId:record.caseId,
        doctorId:String(record.doctorId),
        doctorDetails:record.doctorDetails,
        assignmentDate:record.assignmentDate,
        status:record.status || "Doctor Assigned",
        confirmedAt:record.acceptedAt || null,
        acceptedAt:record.acceptedAt || null,
        declinedAt:record.declinedAt || null,
        completedAt:record.completedAt || null,
        assignedAt:record.createdAt || null
    };
}

async function getOrCreateDoctorEmergency(assignment){
    let record = await doctorEmergencyModel.findOne({caseId:assignment.caseId});
    if(record) return record;

    const emergency = await emergencyModel.findOne({caseId:assignment.caseId}).lean();
    if(!emergency) return null;
    const legacyStatus = ["Doctor Assigned","Accepted","Declined","Completed"].includes(assignment.status)
        ? assignment.status
        : "Doctor Assigned";
    record = await doctorEmergencyModel.findOneAndUpdate(
        {caseId:assignment.caseId},
        {$setOnInsert:{
            caseId:assignment.caseId,
            emergencyId:emergency._id,
            patientId:emergency.patientId,
            doctorId:assignment.doctorId,
            hospitalId:emergency.selectedHospitalId,
            assignmentDate:assignment.assignmentDate,
            status:legacyStatus,
            doctorDetails:assignment.doctorDetails,
            emergencyDetails:{
                selectedHospitalName:emergency.selectedHospitalName,
                requiredDepartment:emergency.requiredDepartment,
                requiredSpecialization:emergency.requiredSpecialization,
                severity:emergency.severity,
                whatHappened:emergency.whatHappened,
                currentSymptoms:emergency.currentSymptoms,
                whenDidItStart:emergency.whenDidItStart,
                currentCondition:emergency.currentCondition
            },
            patientMedicalHistory:emergency.patientMedicalHistory || null,
            acceptedAt:assignment.acceptedAt || assignment.confirmedAt || null,
            declinedAt:assignment.declinedAt || null,
            completedAt:assignment.completedAt || null,
            statusHistory:[{
                status:legacyStatus,
                at:assignment.updatedAt || assignment.createdAt || new Date()
            }],
            createdAt:assignment.createdAt || new Date()
        }},
        {new:true,upsert:true,setDefaultsOnInsert:true}
    );
    return record;
}

async function findDoctorEmergency(caseId,doctorId){
    const existingRecord = await doctorEmergencyModel.findOne({caseId,doctorId});
    if(existingRecord) return existingRecord;

    const legacyAssignment = await assignModel.findOne({caseId,doctorId}).lean();
    if(!legacyAssignment) return null;
    const record = await getOrCreateDoctorEmergency(legacyAssignment);
    return record && String(record.doctorId) === String(doctorId) ? record : null;
}

async function getAssignedEmergencies(req,res){
    try{
        const doctorId = req.user?.id;
        if(!doctorId){
            return res.status(401).json({success:false,message:"Doctor session is required"});
        }

        const legacyAssignments = await assignModel.find({doctorId}).sort({createdAt:-1}).lean();
        for(const legacyAssignment of legacyAssignments){
            await getOrCreateDoctorEmergency(legacyAssignment);
        }
        const doctorEmergencies = await doctorEmergencyModel.find({doctorId}).sort({createdAt:-1}).lean();
        const cases = await emergencyModel.find({caseId:{$in:doctorEmergencies.map(item => item.caseId)}}).lean();
        const caseMap = new Map(cases.map(item => [item.caseId,item]));
        const patientIds = [...new Set(cases.map(item => item.patientId).filter(Boolean))];
        const patients = patientIds.length
            ? await patientModel.find({patientId:{$in:patientIds}}).select("patientId fullName dateOfBirth gender bloodGroup allergies medicalConditions medications emergencyContact").lean()
            : [];
        const patientMap = new Map(patients.map(item => [item.patientId,item]));

        return res.status(200).json({
            success:true,
            cases: doctorEmergencies.map(doctorEmergency => {
                const emergency = caseMap.get(doctorEmergency.caseId) || null;
                const patient = emergency ? patientMap.get(emergency.patientId) : null;
                return {
                    caseId:doctorEmergency.caseId,
                    status:emergency?.status || doctorEmergency.status || "Doctor Assigned",
                    severity:emergency?.severity || "Serious",
                    patientName:patient?.fullName || "Not available",
                    age:patient ? patientAge(patient.dateOfBirth) : null,
                    gender:patient?.gender || null,
                    requiredDepartment:emergency?.requiredDepartment || null,
                    requiredSpecialization:emergency?.requiredSpecialization || null,
                    whatHappened:emergency?.whatHappened || null,
                    currentSymptoms:emergency?.currentSymptoms || null,
                    whenDidItStart:emergency?.whenDidItStart || null,
                    currentCondition:emergency?.currentCondition || null,
                    assignment:normalizeDoctorEmergency(doctorEmergency),
                    emergency: emergency ? {
                        caseId:emergency.caseId,
                        patientId:emergency.patientId,
                        status:emergency.status,
                        severity:emergency.severity,
                        selectedHospitalName:emergency.selectedHospitalName,
                        statusHistory:emergency.statusHistory || [],
                        patientArrivedAt:emergency.patientArrivedAt || null,
                        patientReceivedAt:emergency.patientReceivedAt || null
                    } : null,
                    patientArrivedAt:emergency?.patientArrivedAt || null,
                    patient: patient ? {
                        patientId: patient.patientId,
                        fullName: patient.fullName,
                        gender: patient.gender,
                        age: patientAge(patient.dateOfBirth),
                        bloodGroup: patient.bloodGroup || "Not available",
                        allergies: patient.allergies || "Not available",
                        medicalConditions: patient.medicalConditions || "Not available",
                        medications: patient.medications || "Not available",
                        emergencyContact: patient.emergencyContact || null
                    } : null
                };
            })
        });
    }catch(error){
        console.error("GET ASSIGNED EMERGENCIES ERROR:",error);
        return res.status(500).json({success:false,message:"Could not load assigned emergencies"});
    }
}

async function getAssignedEmergencyCase(req,res){
    try{
        const caseId = String(req.params.caseId || "").trim();
        if(!caseId){
            return res.status(400).json({success:false,message:"Case ID is required"});
        }

        const assignment = await findDoctorEmergency(caseId,req.user.id);
        if(!assignment || String(assignment.doctorId) !== String(req.user.id)){
            return res.status(403).json({success:false,message:"This case is not assigned to the active doctor"});
        }

        const emergency = await emergencyModel.findOne({caseId}).lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }

        const patient = await patientModel.findOne({patientId:emergency.patientId})
            .select("patientId fullName dateOfBirth gender bloodGroup allergies medicalConditions medications emergencyContact additionalInfo")
            .lean();

        return res.status(200).json({
            success:true,
            case:{
                caseId:emergency.caseId,
                patientId:emergency.patientId,
                patientName:patient?.fullName || "Not available",
                age:patient ? patientAge(patient.dateOfBirth) : null,
                gender:patient?.gender || null,
                selectedHospitalName:emergency.selectedHospitalName,
                requiredDepartment:emergency.requiredDepartment,
                requiredSpecialization:emergency.requiredSpecialization,
                whatHappened:emergency.whatHappened,
                currentSymptoms:emergency.currentSymptoms,
                otherSymptom:emergency.otherSymptom,
                whenDidItStart:emergency.whenDidItStart,
                currentCondition:emergency.currentCondition,
                severity:emergency.severity,
                status:emergency.status,
                hasEmergencyReport:Boolean(emergency.reportPdfUrl),
                statusHistory:emergency.statusHistory || [],
                patientArrivedAt:emergency.patientArrivedAt || null,
                patientReceivedAt:emergency.patientReceivedAt || null,
                patient: patient ? {
                    patientId:patient.patientId,
                    fullName:patient.fullName,
                    gender:patient.gender,
                    age:patientAge(patient.dateOfBirth),
                    bloodGroup:patient.bloodGroup || "Not available",
                    allergies:patient.allergies || "Not available",
                    medicalConditions:patient.medicalConditions || "Not available",
                    medications:patient.medications || "Not available",
                    additionalInfo:patient.additionalInfo || "Not available",
                    emergencyContact:patient.emergencyContact || null
                } : null,
                assignment:normalizeDoctorEmergency(assignment)
            }
        });
    }catch(error){
        console.error("GET ASSIGNED EMERGENCY CASE ERROR:",error);
        return res.status(500).json({success:false,message:"Could not load the assigned emergency case"});
    }
}

async function confirmEmergencyAssignment(req,res){
    try{
        const caseId = String(req.params.caseId || "").trim();
        if(!caseId){
            return res.status(400).json({success:false,message:"Case ID is required"});
        }

        const assignment = await findDoctorEmergency(caseId,req.user.id);
        if(!assignment || String(assignment.doctorId) !== String(req.user.id)){
            return res.status(403).json({success:false,message:"This case is not assigned to the active doctor"});
        }

        const emergency = await emergencyModel.findOne({caseId}).lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }

        if(assignment.status && assignment.status !== "Doctor Assigned"){
            return res.status(409).json({success:false,message:"This assignment is no longer awaiting confirmation."});
        }
        if(!["Doctor Assigned","Preparing","Patient Arriving"].includes(emergency.status)){
            return res.status(409).json({success:false,message:"This emergency is not in a state that can be confirmed."});
        }

        const confirmedAt = new Date();
        const updatedAssignment = await doctorEmergencyModel.findOneAndUpdate(
            {caseId, doctorId:req.user.id, status:"Doctor Assigned"},
            {
                $set:{
                    status:"Accepted",
                    acceptedAt:confirmedAt,
                    declinedAt:null
                },
                $push:{statusHistory:{
                    status:"Accepted",
                    at:confirmedAt,
                    actorId:String(req.user.id),
                    actorRole:"doctor"
                }}
            },
            {new:true}
        ).lean();
        if(!updatedAssignment){
            return res.status(409).json({success:false,message:"This assignment has already changed; refresh the case."});
        }
        try{
            await assignModel.updateOne(
                {caseId,doctorId:req.user.id},
                {
                    $set:{status:"Accepted",acceptedAt:confirmedAt,confirmedAt,declinedAt:null},
                    $push:{statusHistory:{
                        status:"Accepted",
                        at:confirmedAt,
                        actorId:String(req.user.id),
                        actorRole:"doctor"
                    }}
                }
            );
        }catch(syncError){
            console.error("Could not synchronize the legacy emergency assignment after confirmation:",syncError);
        }

        return res.status(200).json({
            success:true,
            message:"Emergency case confirmed",
            caseId,
            case:emergency,
            assignment:normalizeDoctorEmergency(updatedAssignment)
        });
    }catch(error){
        console.error("CONFIRM EMERGENCY ASSIGNMENT ERROR:",error);
        return res.status(500).json({success:false,message:"Could not confirm the emergency assignment"});
    }
}

async function declineEmergencyAssignment(req,res){
    try{
        const caseId = String(req.params.caseId || "").trim();
        if(!caseId){
            return res.status(400).json({success:false,message:"Case ID is required"});
        }

        const assignment = await findDoctorEmergency(caseId,req.user.id);
        if(!assignment || String(assignment.doctorId) !== String(req.user.id)){
            return res.status(403).json({success:false,message:"This case is not assigned to the active doctor"});
        }

        if(assignment.status === "Completed"){
            return res.status(409).json({success:false,message:"A completed case cannot be declined"});
        }
        if(assignment.status !== "Doctor Assigned"){
            return res.status(409).json({success:false,message:"Only an unconfirmed assignment can be declined"});
        }

        const declinedAt = new Date();
        const updatedAssignment = await doctorEmergencyModel.findOneAndUpdate(
            {caseId, doctorId:req.user.id},
            {
                $set:{status:"Declined",declinedAt,acceptedAt:assignment.acceptedAt || null},
                $push:{statusHistory:{
                    status:"Declined",
                    at:declinedAt,
                    actorId:String(req.user.id),
                    actorRole:"doctor"
                }}
            },
            {new:true}
        ).lean();
        if(!updatedAssignment){
            return res.status(409).json({success:false,message:"This assignment has already changed; refresh the case."});
        }
        try{
            await assignModel.updateOne(
                {caseId,doctorId:req.user.id},
                {
                    $set:{status:"Declined",declinedAt:updatedAssignment.declinedAt,acceptedAt:assignment.acceptedAt || null},
                    $push:{statusHistory:{
                        status:"Declined",
                        at:declinedAt,
                        actorId:String(req.user.id),
                        actorRole:"doctor"
                    }}
                }
            );
        }catch(syncError){
            console.error("Could not synchronize the legacy emergency assignment after decline:",syncError);
        }

        return res.status(200).json({
            success:true,
            message:"Emergency assignment declined",
            caseId,
            assignment:normalizeDoctorEmergency(updatedAssignment)
        });
    }catch(error){
        console.error("DECLINE EMERGENCY ASSIGNMENT ERROR:",error);
        return res.status(500).json({success:false,message:"Could not decline the emergency assignment"});
    }
}

async function completeEmergencyCase(req,res){
    try{
        const caseId = String(req.params.caseId || "").trim();
        if(!caseId){
            return res.status(400).json({success:false,message:"Case ID is required"});
        }

        const assignment = await findDoctorEmergency(caseId,req.user.id);
        if(!assignment || String(assignment.doctorId) !== String(req.user.id)){
            return res.status(403).json({success:false,message:"This case is not assigned to the active doctor"});
        }
        if(assignment.status !== "Accepted"){
            return res.status(409).json({success:false,message:"Confirm this assignment before completing the case"});
        }

        const emergency = await emergencyModel.findOne({caseId}).lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }

        if(emergency.status !== "Under Care"){
            return res.status(409).json({success:false,message:"The case must be under care before it can be completed"});
        }

        const completedAt = new Date();
        const completedDoctorEmergency = await doctorEmergencyModel.findOneAndUpdate(
            {caseId,doctorId:req.user.id,status:"Accepted"},
            {
                $set:{status:"Completed",completedAt},
                $push:{statusHistory:{
                    status:"Completed",
                    at:completedAt,
                    actorId:String(req.user.id),
                    actorRole:"doctor"
                }}
            },
            {new:true}
        ).lean();
        if(!completedDoctorEmergency){
            return res.status(409).json({success:false,message:"The doctor emergency assignment changed while completing"});
        }
        const restoreAcceptedAssignment = async ()=>{
            await doctorEmergencyModel.updateOne(
                {caseId,doctorId:req.user.id,status:"Completed",completedAt},
                {
                    $set:{status:"Accepted"},
                    $unset:{completedAt:1},
                    $pull:{statusHistory:{status:"Completed",at:completedAt}}
                }
            );
        };
        let updatedEmergency;
        try{
            updatedEmergency = await emergencyModel.findOneAndUpdate(
                {caseId,status:"Under Care"},
                {
                    $set:{status:"Completed"},
                    $unset:{activePatientId:1},
                    $push:{statusHistory:{
                        status:"Completed",
                        at:completedAt,
                        actorId:String(req.user.id),
                        actorRole:"doctor"
                    }}
                },
                {new:true}
            ).lean();
        }catch(error){
            try{
                await restoreAcceptedAssignment();
            }catch(rollbackError){
                console.error("Could not roll back the emergency assignment after completion failed:",rollbackError);
            }
            throw error;
        }
        if(!updatedEmergency){
            await restoreAcceptedAssignment();
            return res.status(409).json({success:false,message:"The emergency case state changed while completing"});
        }
        try{
            await assignModel.updateOne(
                {caseId, doctorId:req.user.id},
                {
                    $set:{status:"Completed", completedAt},
                    $push:{statusHistory:{
                        status:"Completed",
                        at:completedAt,
                        actorId:String(req.user.id),
                        actorRole:"doctor"
                    }}
                }
            );
        }catch(syncError){
            console.error("Could not synchronize the legacy emergency assignment after completion:",syncError);
        }

        return res.status(200).json({
            success:true,
            message:"Emergency case completed",
            caseId,
            case:updatedEmergency,
            assignment:normalizeDoctorEmergency(completedDoctorEmergency)
        });
    }catch(error){
        console.error("COMPLETE EMERGENCY CASE ERROR:",error);
        return res.status(500).json({success:false,message:"Could not complete the emergency case"});
    }
}

async function getEmergencyMedicalHistory(req,res){
    try{
        const caseId = String(req.params.caseId || "").trim();
        if(!caseId){
            return res.status(400).json({success:false,message:"Case ID is required"});
        }

        const assignment = await findDoctorEmergency(caseId,req.user.id);
        if(!assignment || String(assignment.doctorId) !== String(req.user.id)){
            return res.status(403).json({success:false,message:"This case is not assigned to the active doctor"});
        }

        const emergency = await emergencyModel.findOne({caseId}).lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }

        const patient = await patientModel.findOne({patientId:emergency.patientId})
            .select("patientId fullName bloodGroup allergies medicalConditions medications emergencyContact additionalInfo")
            .lean();

        const submittedHistory = assignment.patientMedicalHistory || emergency.patientMedicalHistory;
        const patientHistory = submittedHistory
            ? null
            : await medicalHistoryModel.findOne({patientId:emergency.patientId}).lean();
        const savedDocuments = submittedHistory?.documents;
        const documents = Array.isArray(savedDocuments)
            ? savedDocuments
            : Array.isArray(patientHistory?.medicalHistory) ? patientHistory.medicalHistory : [];
        const careInfo = {
            bloodGroup: submittedHistory?.bloodGroup || patient?.bloodGroup || "Not available",
            allergies: submittedHistory?.allergies || patient?.allergies || "Not available",
            existingConditions: submittedHistory?.existingConditions || patient?.medicalConditions || "Not available",
            currentMedications: submittedHistory?.currentMedications || patient?.medications || "Not available",
            previousDiagnoses: [],
            previousConsultations: [],
            medicalHistory: submittedHistory?.additionalInfo || patient?.additionalInfo || "Not available",
            documents:documents.map((document,index) => ({
                title: document.title || "Medical document",
                hospitalName: document.hospitalName || "Not available",
                hospitalLocation: document.hospitalLocation || "Not available",
                department: document.department || "Other",
                doctor: document.doctor || "Not available",
                year: document.year || null,
                fileName: document.fileName || "No document uploaded",
                hasDocument: Boolean(document.hasDocument || document.reportPdfUrl),
                uploadedAt:document.uploadedAt || null,
                documentIndex:index
            })),
            emergencyContact: submittedHistory?.emergencyContact || patient?.emergencyContact || {
                fullName:"Not available",
                mobNo:"Not available",
                relationship:"Not available"
            },
            relevantPrescriptions: []
        };

        return res.status(200).json({
            success:true,
            caseId,
            patientId: emergency.patientId,
            medicalHistory: careInfo,
            assignment:normalizeDoctorEmergency(assignment),
            patient: patient ? {
                patientId: patient.patientId,
                fullName: patient.fullName,
                bloodGroup: patient.bloodGroup || "Not available",
                allergies: patient.allergies || "Not available",
                emergencyContact: patient.emergencyContact || null
            } : null
        });
    }catch(error){
        console.error("GET EMERGENCY MEDICAL HISTORY ERROR:",error);
        return res.status(500).json({success:false,message:"Could not load the medical history"});
    }
}

async function getEmergencyMedicalDocument(req,res){
    let upstream;
    try{
        const caseId = String(req.params.caseId || "").trim();
        const documentIndex = Number(req.params.documentIndex);
        if(!caseId || !Number.isSafeInteger(documentIndex) || documentIndex < 0){
            return res.status(400).json({success:false,message:"A valid case and document are required"});
        }

        const assignment = await findDoctorEmergency(caseId,req.user.id);
        if(!assignment || String(assignment.doctorId) !== String(req.user.id)){
            return res.status(403).json({success:false,message:"This case is not assigned to the active doctor"});
        }

        const emergency = await emergencyModel.findOne({caseId}).lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }

        const submittedHistory = assignment.patientMedicalHistory || emergency.patientMedicalHistory;
        const snapshotDocuments = submittedHistory?.documents;
        const documents = Array.isArray(snapshotDocuments)
            ? snapshotDocuments
            : (await medicalHistoryModel.findOne({patientId:emergency.patientId})
                .select("medicalHistory").lean())?.medicalHistory || [];
        const snapshotDocument = documents[documentIndex];
        if(!snapshotDocument || !(snapshotDocument.hasDocument || snapshotDocument.reportPdfUrl)){
            return res.status(404).json({success:false,message:"This medical document is not available for the emergency case"});
        }

        const historyDocument = await medicalHistoryModel.findOne({patientId:emergency.patientId})
            .select("medicalHistory").lean();
        const records = historyDocument?.medicalHistory || [];
        let medicalRecord;
        if(snapshotDocument.medicalRecordId){
            medicalRecord = records.find(record => String(record._id) === String(snapshotDocument.medicalRecordId));
        }else{
            const sameValue = (left,right) => String(left || "").trim() === String(right || "").trim();
            const matches = records.filter(record =>
                sameValue(record.title,snapshotDocument.title) &&
                sameValue(record.fileName,snapshotDocument.fileName) &&
                sameValue(record.hospitalName,snapshotDocument.hospitalName) &&
                Number(record.year || 0) === Number(snapshotDocument.year || 0) &&
                (!snapshotDocument.uploadedAt ||
                    new Date(record.uploadedAt).getTime() === new Date(snapshotDocument.uploadedAt).getTime())
            );
            if(matches.length > 1){
                return res.status(409).json({success:false,message:"This document cannot be uniquely matched to the emergency snapshot"});
            }
            medicalRecord = matches[0];
        }

        if(!medicalRecord?.reportPdfUrl){
            return res.status(404).json({success:false,message:"The medical document is no longer available"});
        }

        const documentUrl = new URL(medicalRecord.reportPdfUrl);
        if(documentUrl.protocol !== "https:" ||
           (documentUrl.hostname !== "ik.imagekit.io" && !documentUrl.hostname.endsWith(".imagekit.io"))){
            console.error("Rejected medical document URL with an unexpected storage host");
            return res.status(502).json({success:false,message:"The medical document storage location is invalid"});
        }

        upstream = await fetch(documentUrl, {redirect:"error",signal:AbortSignal.timeout(15000)});
        if(!upstream.ok || !upstream.body){
            console.error("Medical document storage returned an unsuccessful response:",upstream.status);
            return res.status(502).json({success:false,message:"Could not retrieve the medical document"});
        }
        if(!/^application\/pdf(?:\s*;|$)/i.test(upstream.headers.get("content-type") || "")){
            console.error("Medical document storage returned a non-PDF response");
            return res.status(502).json({success:false,message:"The stored medical document is not a PDF"});
        }

        const fileName = String(medicalRecord.fileName || "medical-record.pdf")
            .replace(/[\r\n"]/g,"_");
        res.set({
            "Content-Type":"application/pdf",
            "Content-Disposition":`inline; filename="${fileName}"`,
            "Cache-Control":"private, no-store",
            "X-Content-Type-Options":"nosniff",
            "Content-Security-Policy":"sandbox"
        });
        await pipeline(Readable.fromWeb(upstream.body),res);
    }catch(error){
        if(error.name === "AbortError" || error.name === "TimeoutError"){
            console.error("MEDICAL DOCUMENT FETCH TIMED OUT:",error);
            if(!res.headersSent){
                return res.status(504).json({success:false,message:"Timed out retrieving the medical document"});
            }
        }else{
            console.error("GET EMERGENCY MEDICAL DOCUMENT ERROR:",error);
            if(!res.headersSent){
                return res.status(500).json({success:false,message:"Could not open the medical document"});
            }
        }
        if(!res.destroyed) res.destroy();
    }
}

module.exports = {
    getDoctors,
    createDoctor,
    updateDoctor,
    getAssignedEmergencies,
    getAssignedEmergencyCases:getAssignedEmergencies,
    getAssignedEmergencyCase,
    confirmEmergencyAssignment,
    confirmEmergency:confirmEmergencyAssignment,
    declineEmergencyAssignment,
    declineEmergency:declineEmergencyAssignment,
    completeEmergencyCase,
    completeEmergency:    completeEmergencyCase,
    getEmergencyMedicalHistory,
    getEmergencyMedicalDocument,
    getMedicalHistoryForCase:getEmergencyMedicalHistory
};