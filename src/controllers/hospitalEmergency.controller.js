const emergencyModel = require("../models/emergency.model");
const patientModel = require("../models/patient.model");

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

function caseSummary(emergency,patient){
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
        createdAt:emergency.createdAt
    };
}

async function getCases(req,res){
    try{
        const emergencies = await emergencyModel.find({selectedHospitalId:req.hospitalId})
            .sort({createdAt:-1}).lean();
        const patients = await patientModel.find({
            patientId:{$in:emergencies.map(emergency => emergency.patientId)}
        }).select("patientId fullName dateOfBirth gender").lean();
        const patientsById = new Map(patients.map(patient => [patient.patientId,patient]));
        return res.json({
            success:true,
            cases:emergencies
                .filter(emergency => patientsById.has(emergency.patientId))
                .map(emergency => caseSummary(emergency,patientsById.get(emergency.patientId)))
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
        return res.json({success:true,case:caseSummary(emergency,patient)});
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not load the emergency case"});
    }
}

async function updateCaseStatus(req,res){
    const nextStatus = String(req.body.status || "");
    const statusIndex = CASE_STATUS_FLOW.indexOf(nextStatus);
    if(statusIndex < 1){
        return res.status(400).json({success:false,message:"Invalid emergency status"});
    }
    try{
        const current = await emergencyModel.findOne({
            caseId:req.params.caseId,
            selectedHospitalId:req.hospitalId
        }).select("_id status").lean();
        if(!current){
            return res.status(404).json({success:false,message:"Emergency case not found"});
        }
        const currentIndex = CASE_STATUS_FLOW.indexOf(current.status);
        if(statusIndex !== currentIndex + 1){
            return res.status(409).json({success:false,message:"Emergency statuses must be updated in order"});
        }
        const update = {
            $set:{status:nextStatus},
            $push:{statusHistory:{status:nextStatus,at:new Date()}}
        };
        if(nextStatus === "Completed"){
            update.$unset = {activePatientId:1};
        }
        const updated = await emergencyModel.findOneAndUpdate({
            _id:current._id,
            status:current.status
        },update,{new:true}).lean();
        if(!updated){
            return res.status(409).json({success:false,message:"Emergency status changed; refresh the case and try again"});
        }
        const patient = await patientModel.findOne({patientId:updated.patientId})
            .select("-password -email -mobNo -medicalHistory -profilePhotoFileId").lean();
        if(!patient){
            return res.status(404).json({success:false,message:"Patient record not found"});
        }
        return res.json({success:true,case:caseSummary(updated,patient)});
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not update the emergency status"});
    }
}

module.exports = {getCases,getCase,updateCaseStatus,CASE_STATUS_FLOW};
