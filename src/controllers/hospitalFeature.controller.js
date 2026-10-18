const mongoose = require("mongoose");
const doctorModel = require("../models/doctor.model");
const emergencyModel = require("../models/emergency.model");
const assignModel = require("../models/assign.model");
const doctorEmergencyModel = require("../models/doctorEmergency.model");

const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

async function filterDoctor(req,res){
    try{
        const doctors = await doctorModel.find({
            hospital:req.hospitalId,
            status:{$in:["Active","On Leave"]}
        })
            .select("fullName department specialization qualification experienceYears availability status profileImage")
            .sort({fullName:1})
            .lean();

        return res.status(200).json({success:true,doctors});
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not load hospital doctors"});
    }
}

async function assignDoctor(req,res){
    let assignment;
    let doctorEmergency;
    let previousAssignment;
    let previousDoctorEmergency;
    let assignmentCreated = false;
    let doctorEmergencyCreated = false;
    const restorePriorAssignment = async ()=>{
        if(doctorEmergencyCreated && doctorEmergency){
            await doctorEmergencyModel.deleteOne({_id:doctorEmergency._id});
        }else if(previousDoctorEmergency){
            await doctorEmergencyModel.replaceOne({_id:previousDoctorEmergency._id},previousDoctorEmergency);
        }
        if(assignmentCreated && assignment){
            await assignModel.deleteOne({_id:assignment._id});
        }else if(previousAssignment){
            await assignModel.replaceOne({_id:previousAssignment._id},previousAssignment);
        }
    };
    try{
        const {caseId,doctorId} = req.params;
        const assignmentDate = typeof req.body?.date === "string" ? req.body.date : "";
        const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(assignmentDate)
            ? new Date(`${assignmentDate}T00:00:00.000Z`)
            : null;
        if(!parsedDate || Number.isNaN(parsedDate.getTime()) ||
           parsedDate.toISOString().slice(0,10) !== assignmentDate){
            return res.status(400).json({success:false,message:"Please select a valid assignment date"});
        }
        if(!mongoose.Types.ObjectId.isValid(doctorId)){
            return res.status(400).json({success:false,message:"Please select a valid doctor"});
        }

        const emergency = await emergencyModel.findOne({
            caseId,
            selectedHospitalId:req.hospitalId
        }).lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }
        if(emergency.status !== "Hospital Accepted"){
            return res.status(409).json({
                success:false,
                message:"Accept the emergency case before assigning a doctor"
            });
        }
        const existingAssignment = await assignModel.findOne({caseId}).lean();
        if(existingAssignment && existingAssignment.status !== "Declined"){
            return res.status(409).json({success:false,message:"A doctor is already assigned to this case"});
        }
        const existingDoctorEmergency = await doctorEmergencyModel.findOne({caseId}).lean();
        if(existingDoctorEmergency && existingDoctorEmergency.status !== "Declined"){
            return res.status(409).json({success:false,message:"A doctor is already assigned to this case"});
        }

        const doctor = await doctorModel.findOne({
            _id:doctorId,
            hospital:req.hospitalId,
            status:"Active"
        }).select("fullName department specialization qualification experienceYears availability profileImage").lean();
        if(!doctor){
            return res.status(404).json({success:false,message:"This active doctor was not found at your hospital"});
        }
        const weekday = DAY_NAMES[parsedDate.getUTCDay()];
        if(!doctor.availability?.some(slot => slot.day === weekday)){
            return res.status(409).json({success:false,message:"The selected doctor is not available on this date"});
        }

        previousAssignment = existingAssignment;
        previousDoctorEmergency = existingDoctorEmergency;
        const assignmentData = {
            caseId,
            emergencyId:emergency._id,
            patientId:emergency.patientId,
            doctorId:doctor._id,
            doctorDetails:{
                fullName:doctor.fullName,
                department:doctor.department,
                specialization:doctor.specialization,
                qualification:doctor.qualification,
                experienceYears:doctor.experienceYears,
                profileImage:doctor.profileImage
            },
            emergencyDetails:{
                caseId:emergency.caseId,
                patientId:emergency.patientId,
                selectedHospitalId:emergency.selectedHospitalId,
                selectedHospitalName:emergency.selectedHospitalName
            },
            assignmentDate,
            status:"Doctor Assigned",
            confirmedAt:null,
            acceptedAt:null,
            declinedAt:null,
            completedAt:null
        };
        assignment = existingAssignment
            ? await assignModel.findOneAndUpdate(
                {_id:existingAssignment._id},
                {
                    $set:assignmentData,
                    $push:{statusHistory:{
                        status:"Doctor Assigned",
                        at:new Date(),
                        actorId:String(req.hospitalId),
                        actorRole:"hospital"
                    }}
                },
                {new:true}
            )
            : await assignModel.create({
                ...assignmentData,
                statusHistory:[{
                    status:"Doctor Assigned",
                    at:new Date(),
                    actorId:String(req.hospitalId),
                    actorRole:"hospital"
                }]
            });
        assignmentCreated = !existingAssignment;

        const doctorEmergencyData = {
            caseId,
            emergencyId:emergency._id,
            patientId:emergency.patientId,
            doctorId:doctor._id,
            hospitalId:req.hospitalId,
            assignmentDate,
            status:"Doctor Assigned",
            doctorDetails:{
                fullName:doctor.fullName,
                department:doctor.department,
                specialization:doctor.specialization,
                qualification:doctor.qualification,
                experienceYears:doctor.experienceYears,
                profileImage:doctor.profileImage
            },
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
            patientMedicalHistory:emergency.patientMedicalHistory || null
        };
        doctorEmergency = existingDoctorEmergency
            ? await doctorEmergencyModel.findOneAndUpdate(
                {_id:existingDoctorEmergency._id},
                {
                    $set:doctorEmergencyData,
                    $unset:{acceptedAt:1,declinedAt:1,completedAt:1},
                    $push:{statusHistory:{
                        status:"Doctor Assigned",
                        at:new Date(),
                        actorId:String(req.hospitalId),
                        actorRole:"hospital"
                    }}
                },
                {new:true}
            )
            : await doctorEmergencyModel.create({
                ...doctorEmergencyData,
                statusHistory:[{
                    status:"Doctor Assigned",
                    at:new Date(),
                    actorId:String(req.hospitalId),
                    actorRole:"hospital"
                }]
            });
        doctorEmergencyCreated = !existingDoctorEmergency;

        const updatedEmergency = await emergencyModel.findOneAndUpdate({
            _id:emergency._id,
            selectedHospitalId:req.hospitalId,
            status:"Hospital Accepted"
        },{
            $set:{status:"Doctor Assigned"},
            $push:{statusHistory:{
                status:"Doctor Assigned",
                at:new Date(),
                actorId:String(req.hospitalId),
                actorRole:"hospital"
            }}
        },{new:true}).select("caseId status statusHistory").lean();
        if(!updatedEmergency){
            await restorePriorAssignment();
            doctorEmergency = null;
            assignment = null;
            return res.status(409).json({
                success:false,
                message:"Emergency status changed; refresh the case and try again"
            });
        }

        return res.status(201).json({
            success:true,
            assignment:{
                caseId:assignment.caseId,
                doctorId:String(assignment.doctorId),
                doctorDetails:assignment.doctorDetails,
                assignmentDate:assignment.assignmentDate,
                status:assignment.status || "Doctor Assigned",
                assignedAt:assignment.createdAt,
                confirmedAt:assignment.confirmedAt || null,
                acceptedAt:assignment.acceptedAt || null,
                declinedAt:assignment.declinedAt || null,
                completedAt:assignment.completedAt || null
            },
            doctorEmergencyId:String(doctorEmergency._id),
            case:updatedEmergency
        });
    }catch(error){
        try{
            await restorePriorAssignment();
        }catch(cleanupError){
            console.error("Could not roll back the incomplete doctor assignment:",cleanupError);
        }
        if(error.code === 11000){
            return res.status(409).json({success:false,message:"A doctor is already assigned to this case"});
        }
        console.error(error);
        return res.status(500).json({success:false,message:"Could not assign the doctor"});
    }
}

module.exports = {filterDoctor,assignDoctor};
