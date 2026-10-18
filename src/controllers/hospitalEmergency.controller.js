const emergencyModel = require("../models/emergency.model");
const patientModel = require("../models/patient.model");
const assignModel = require("../models/assign.model");
const doctorEmergencyModel = require("../models/doctorEmergency.model");

const CASE_STATUS_FLOW = [
    "Incoming",
    "Hospital Accepted",
    "Doctor Assigned",
    "Preparing",
    "Patient Arriving",
    "Under Care",
    "Completed"
];

function patientAge(dateOfBirth){
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    return today.getFullYear() - birthDate.getFullYear() -
        ((today.getMonth() < birthDate.getMonth() ||
          (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) ? 1 : 0);
}

function assignmentSummary(assignment){
    if(!assignment) return null;
    return {
        caseId:assignment.caseId,
        doctorId:String(assignment.doctorId),
        doctorDetails:assignment.doctorDetails,
        assignmentDate:assignment.assignmentDate,
        status:assignment.status || "Doctor Assigned",
        assignedAt:assignment.createdAt,
        confirmedAt:assignment.confirmedAt || assignment.acceptedAt || null,
        acceptedAt:assignment.acceptedAt || null,
        declinedAt:assignment.declinedAt || null,
        completedAt:assignment.completedAt || null
    };
}

function caseSummary(emergency,patient,assignment){
    return {
        caseId:emergency.caseId,
        patientId:emergency.patientId,
        patientName:patient.fullName,
        age:patientAge(patient.dateOfBirth),
        gender:patient.gender,
        selectedHospitalId:emergency.selectedHospitalId,
        selectedHospitalName:emergency.selectedHospitalName,
        requiredDepartment:emergency.requiredDepartment,
        requiredSpecialization:emergency.requiredSpecialization,
        whatHappened:emergency.whatHappened,
        currentSymptoms:emergency.currentSymptoms,
        otherSymptom:emergency.otherSymptom,
        whenDidItStart:emergency.whenDidItStart,
        currentCondition:emergency.currentCondition,
        reportUrl:emergency.reportPdfUrl,
        bloodGroup:patient.bloodGroup,
        allergies:patient.allergies,
        medicalConditions:patient.medicalConditions,
        medications:patient.medications,
        emergencyContact:patient.emergencyContact,
        severity:emergency.severity,
        status:emergency.status,
        statusHistory:emergency.statusHistory,
        isArchived:emergency.isArchived === true,
        archivedAt:emergency.archivedAt || null,
        patientArrivedAt:emergency.patientArrivedAt || null,
        patientReceivedAt:emergency.patientReceivedAt || null,
        createdAt:emergency.createdAt,
        assignment:assignmentSummary(assignment)
    };
}

async function getCases(req,res){
    try{
        const archiveFilter = req.query.archived === "true"
            ? {isArchived:true}
            : {$or:[{isArchived:false},{isArchived:{$exists:false}}]};
        const emergencies = await emergencyModel.find({
            selectedHospitalId:req.hospitalId,
            ...archiveFilter
        })
            .sort({createdAt:-1}).lean();
        const patients = await patientModel.find({
            patientId:{$in:emergencies.map(emergency => emergency.patientId)}
        }).select("patientId fullName dateOfBirth gender").lean();
        const patientsById = new Map(patients.map(patient => [patient.patientId,patient]));
        const doctorEmergencies = await doctorEmergencyModel.find({
            caseId:{$in:emergencies.map(emergency => emergency.caseId)}
        }).select("caseId doctorId doctorDetails assignmentDate createdAt status acceptedAt declinedAt completedAt").lean();
        const legacyAssignments = await assignModel.find({
            caseId:{$in:emergencies.map(emergency => emergency.caseId)}
        }).select("caseId doctorId doctorDetails assignmentDate createdAt status confirmedAt acceptedAt declinedAt completedAt").lean();
        const assignmentMap = new Map(legacyAssignments.map(assignment => [assignment.caseId, assignment]));
        doctorEmergencies.forEach(assignment => assignmentMap.set(assignment.caseId,assignment));
        return res.json({
            success:true,
            cases:emergencies
                .filter(emergency => patientsById.has(emergency.patientId))
                .map(emergency => caseSummary(
                    emergency,
                    patientsById.get(emergency.patientId),
                    assignmentMap.get(emergency.caseId)
                ))
        });
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not load emergency cases"});
    }
}

async function getCase(req,res){
    try{
        const emergency = await emergencyModel.findOne({
            caseId:req.params.caseId,
            selectedHospitalId:req.hospitalId
        }).lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }
        const patient = await patientModel.findOne({patientId:emergency.patientId})
            .select("-password -email -mobNo -medicalHistory -profilePhotoFileId").lean();
        if(!patient){
            return res.status(404).json({success:false,message:"Patient record not found"});
        }
        const assignment = await doctorEmergencyModel.findOne({caseId:emergency.caseId})
            .select("caseId doctorId doctorDetails assignmentDate createdAt status acceptedAt declinedAt completedAt").lean()
            || await assignModel.findOne({caseId:emergency.caseId})
            .select("caseId doctorId doctorDetails assignmentDate createdAt status confirmedAt acceptedAt declinedAt completedAt").lean();
        return res.json({success:true,case:caseSummary(emergency,patient,assignment)});
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not load the emergency case"});
    }
}

async function hasConfirmedAssignment(caseId,hospitalId){
    const doctorEmergency = await doctorEmergencyModel.findOne({
        caseId,
        hospitalId,
        status:"Accepted"
    }).select("_id").lean();
    if(doctorEmergency) return true;
    const legacyAssignment = await assignModel.findOne({
        caseId,
        status:"Accepted"
    }).select("_id").lean();
    return Boolean(legacyAssignment);
}

async function updateCaseStatus(req,res){
    const nextStatus = String(req.body?.status || "");
    const statusIndex = CASE_STATUS_FLOW.indexOf(nextStatus);
    if(statusIndex < 1){
        return res.status(400).json({success:false,message:"Invalid emergency status"});
    }
    try{
        const current = await emergencyModel.findOne({
            caseId:req.params.caseId,
            selectedHospitalId:req.hospitalId
        }).select("_id status patientArrivedAt patientId").lean();
        if(!current){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }
        if(["Doctor Assigned","Completed"].includes(nextStatus)){
            return res.status(403).json({
                success:false,
                message:nextStatus === "Completed"
                    ? "Only the assigned doctor can complete this emergency case"
                    : "Assign a doctor using the doctor assignment workflow"
            });
        }
        const currentIndex = CASE_STATUS_FLOW.indexOf(current.status);
        if(statusIndex !== currentIndex + 1){
            return res.status(409).json({success:false,message:"Emergency statuses must be updated in order"});
        }
        if(nextStatus === "Hospital Accepted" && current.status !== "Incoming"){
            return res.status(409).json({success:false,message:"Only incoming cases can be accepted"});
        }
        if(["Preparing","Patient Arriving","Under Care"].includes(nextStatus)){
            if(!await hasConfirmedAssignment(req.params.caseId,req.hospitalId)){
                return res.status(409).json({
                    success:false,
                    message:"The assigned doctor must confirm the case before it can progress"
                });
            }
        }
        if(nextStatus === "Patient Arriving" && current.status !== "Preparing"){
            return res.status(409).json({
                success:false,
                message:"Mark the case as Preparing before confirming that the patient is arriving"
            });
        }
        if(nextStatus === "Under Care" && current.status !== "Patient Arriving"){
            return res.status(409).json({
                success:false,
                message:"The patient must be marked as arriving before the case can move Under Care"
            });
        }
        if(nextStatus === "Under Care" && !current.patientArrivedAt){
            return res.status(409).json({
                success:false,
                message:"Confirm that the patient has arrived before moving the case Under Care"
            });
        }
        const patient = await patientModel.findOne({patientId:current.patientId})
            .select("-password -email -mobNo -medicalHistory -profilePhotoFileId").lean();
        if(!patient){
            return res.status(404).json({success:false,message:"Patient record not found"});
        }
        const assignment = await doctorEmergencyModel.findOne({caseId:req.params.caseId})
            .select("caseId doctorId doctorDetails assignmentDate createdAt status acceptedAt declinedAt completedAt").lean()
            || await assignModel.findOne({caseId:req.params.caseId})
                .select("caseId doctorId doctorDetails assignmentDate createdAt status confirmedAt acceptedAt declinedAt completedAt").lean();
        const changedAt = new Date();
        const update = {
            $set:{status:nextStatus},
            $push:{statusHistory:{
                status:nextStatus,
                at:changedAt,
                actorId:String(req.hospitalId),
                actorRole:"hospital"
            }}
        };
        if(nextStatus === "Under Care"){
            update.$set.patientReceivedAt = changedAt;
            update.$set.patientReceivedBy = req.hospitalId;
        }
        const updated = await emergencyModel.findOneAndUpdate({
            _id:current._id,
            status:current.status,
            isArchived:{$ne:true}
        },update,{new:true}).lean();
        if(!updated){
            return res.status(409).json({success:false,message:"Emergency status changed; refresh the case and try again"});
        }
        return res.json({success:true,case:caseSummary(updated,patient,assignment)});
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not update the emergency status"});
    }
}

async function markPatientArrived(req,res){
    try{
        const emergency = await emergencyModel.findOne({
            caseId:req.params.caseId,
            selectedHospitalId:req.hospitalId
        }).select("_id status patientArrivedAt isArchived patientId").lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }
        if(emergency.isArchived){
            return res.status(409).json({success:false,message:"Archived cases cannot be updated"});
        }
        if(emergency.status !== "Patient Arriving"){
            return res.status(409).json({
                success:false,
                message:"The case must be in Patient Arriving before receipt can be confirmed"
            });
        }
        if(emergency.patientArrivedAt){
            return res.status(409).json({success:false,message:"Patient arrival has already been confirmed"});
        }
        if(!await hasConfirmedAssignment(req.params.caseId,req.hospitalId)){
            return res.status(409).json({
                success:false,
                message:"The assigned doctor must confirm the case before patient arrival can be recorded"
            });
        }

        const patient = await patientModel.findOne({patientId:emergency.patientId})
            .select("-password -email -mobNo -medicalHistory -profilePhotoFileId").lean();
        if(!patient){
            return res.status(404).json({success:false,message:"Patient record not found"});
        }
        const assignment = await doctorEmergencyModel.findOne({caseId:req.params.caseId})
            .select("caseId doctorId doctorDetails assignmentDate createdAt status acceptedAt declinedAt completedAt").lean()
            || await assignModel.findOne({caseId:req.params.caseId})
                .select("caseId doctorId doctorDetails assignmentDate createdAt status confirmedAt acceptedAt declinedAt completedAt").lean();
        const arrivedAt = new Date();
        const updated = await emergencyModel.findOneAndUpdate({
            _id:emergency._id,
            status:"Patient Arriving",
            patientArrivedAt:null,
            isArchived:{$ne:true}
        },{
            $set:{
                patientArrivedAt:arrivedAt,
                patientArrivedBy:req.hospitalId
            },
            $push:{arrivalHistory:{
                at:arrivedAt,
                actorId:String(req.hospitalId),
                actorRole:"hospital"
            }}
        },{new:true}).lean();
        if(!updated){
            return res.status(409).json({success:false,message:"The case changed while patient arrival was being confirmed"});
        }

        return res.json({
            success:true,
            message:"Patient arrival confirmed",
            case:caseSummary(updated,patient,assignment)
        });
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not confirm patient arrival"});
    }
}

async function archiveCase(req,res){
    try{
        const emergency = await emergencyModel.findOne({
            caseId:req.params.caseId,
            selectedHospitalId:req.hospitalId
        }).select("_id status isArchived patientId").lean();
        if(!emergency){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }
        if(emergency.status !== "Completed"){
            return res.status(409).json({success:false,message:"Only completed cases can be archived"});
        }
        if(emergency.isArchived){
            return res.status(409).json({success:false,message:"This case is already archived"});
        }

        const patient = await patientModel.findOne({patientId:emergency.patientId})
            .select("-password -email -mobNo -medicalHistory -profilePhotoFileId").lean();
        if(!patient){
            return res.status(404).json({success:false,message:"Patient record not found"});
        }
        const assignment = await doctorEmergencyModel.findOne({caseId:req.params.caseId})
            .select("caseId doctorId doctorDetails assignmentDate createdAt status acceptedAt declinedAt completedAt").lean()
            || await assignModel.findOne({caseId:req.params.caseId})
                .select("caseId doctorId doctorDetails assignmentDate createdAt status confirmedAt acceptedAt declinedAt completedAt").lean();
        const archivedAt = new Date();
        const archived = await emergencyModel.findOneAndUpdate({
            _id:emergency._id,
            status:"Completed",
            isArchived:{$ne:true}
        },{
            $set:{isArchived:true,archivedAt,archivedBy:req.hospitalId},
            $push:{archiveHistory:{
                at:archivedAt,
                actorId:String(req.hospitalId),
                actorRole:"hospital"
            }}
        },{new:true}).lean();
        if(!archived){
            return res.status(409).json({success:false,message:"The case changed while it was being archived"});
        }

        return res.json({
            success:true,
            message:"Emergency case archived",
            case:caseSummary(archived,patient,assignment)
        });
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not archive the emergency case"});
    }
}

module.exports = {getCases,getCase,updateCaseStatus,markPatientArrived,archiveCase,CASE_STATUS_FLOW};
