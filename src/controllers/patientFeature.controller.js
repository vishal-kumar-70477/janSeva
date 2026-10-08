const patientModel = require("../models/patient.model");
const jwt = require("jsonwebtoken");
const {uploadFile} = require("../Services/storage.service")
const hospitalModel = require("../models/hospital.model");
const emergencyModel = require("../models/emergency.model");
const config = require("../config/config");
const {Types} = require("mongoose");

const SPECIALIZATION_MAP = {
    "Chest pain": ["Cardiology"],
    "Breathing difficulty": ["Pulmonology", "Emergency Medicine"],
    "Severe bleeding": ["Emergency Medicine", "General Surgery"],
    "Loss of consciousness": ["Neurology", "Emergency Medicine"],
    "Severe pain": ["General Medicine", "Emergency Medicine"],
    "Accident / Injury": ["Orthopedics", "Emergency Medicine"]
};

function resolveEmergencyDepartment(symptom, otherSymptom, departments = []) {
    let candidates = SPECIALIZATION_MAP[symptom];
    if (symptom === "Other") {
        const text = String(otherSymptom || "");
        if (/chest|heart|cardiac/i.test(text)) candidates = SPECIALIZATION_MAP["Chest pain"];
        else if (/breath|lung|asthma|suffocat/i.test(text)) candidates = SPECIALIZATION_MAP["Breathing difficulty"];
        else if (/bleed|blood loss|wound/i.test(text)) candidates = SPECIALIZATION_MAP["Severe bleeding"];
        else if (/unconscious|faint|collaps|seizure|stroke|head injury/i.test(text)) candidates = SPECIALIZATION_MAP["Loss of consciousness"];
        else if (/fracture|broken|accident|fall|burn|injur/i.test(text)) candidates = SPECIALIZATION_MAP["Accident / Injury"];
        else candidates = ["General Medicine", "Emergency Medicine"];
    }
    candidates = candidates || ["General Medicine", "Emergency Medicine"];
    return candidates.find(department => departments.includes(department)) || null;
}

function specialistForDepartment(department) {
    const names = {
        Cardiology: "Cardiologist",
        Pulmonology: "Pulmonologist",
        "Emergency Medicine": "Emergency Physician",
        "General Surgery": "Surgeon",
        Neurology: "Neurologist",
        "General Medicine": "General Physician",
        Orthopedics: "Orthopedic Specialist"
    };
    return names[department] || "Emergency Physician";
}

function getPatientIdFromRequest(req){
    const refreshToken = req.cookies.refreshToken;

    console.log("🍪 Refresh Token exists:", !!refreshToken);

    if(!refreshToken) return null;

    try {
        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        console.log("🔐 Decoded refresh token:", decoded);
        console.log("🆔 Patient ID from token:", decoded.id);

        return decoded.id;
    } catch(error) {
        console.error("❌ JWT ERROR:", error.message);
        return null;
    }
}
// create emergency
async function createEmergency(req,res){
    let patientObjectId;
    try{
        patientObjectId = getPatientIdFromRequest(req);
    }catch(error){
        return res.status(401).json({success:false,message:"Invalid token"});
    }
    if(!patientObjectId){
        return res.status(401).json({
            success:false,
            message:"Refresh token not found"
        });
    }

    try{
        const {
            whatHappened,
            currentSymptoms,
            otherSymptom,
            whenDidItStart,
            currentCondition,
            selectedHospitalId
        } = req.body;
        if(!whatHappened || !currentSymptoms || !whenDidItStart || !currentCondition || !selectedHospitalId){
            return res.status(400).json({success:false,message:"Please provide the emergency details"});
        }

        const patient = await patientModel.findById(patientObjectId);
        if(!patient){
            return res.status(404).json({success:false,message:"Patient not found"});
        }
        const isEmergencyExist = await emergencyModel.findOne({
            patientId:patient.patientId,
            status:{$ne:"Completed"}
        });
        if(isEmergencyExist){
            return res.status(409).json({
                success:false,
                message:"You already have an active emergency case"
            })
        }
        if(!Types.ObjectId.isValid(selectedHospitalId)){
            return res.status(400).json({success:false,message:"Please select a valid hospital"});
        }
        const hospital = await hospitalModel.findById(selectedHospitalId).select("hospitalId hospitalName emergencyServices departments");
        if(!hospital || !hospital.emergencyServices?.length){
            return res.status(400).json({success:false,message:"The selected hospital is not available for emergency cases"});
        }
        const requiredDepartment = resolveEmergencyDepartment(
            currentSymptoms,
            otherSymptom,
            hospital.departments || []
        );
        if(!requiredDepartment){
            return res.status(400).json({success:false,message:"The selected hospital does not have a suitable emergency department"});
        }
        const activeEmergency = new emergencyModel({
            patientId:patient.patientId,
            activePatientId:patient.patientId,
            selectedHospitalId:hospital._id.toString(),
            selectedHospitalName:hospital.hospitalName,
            requiredDepartment,
            requiredSpecialization:specialistForDepartment(requiredDepartment),
            otherSymptom:currentSymptoms === "Other" ? otherSymptom : "",
            whatHappened,
            currentSymptoms,
            whenDidItStart,
            currentCondition,
            severity:currentCondition === "Unconscious" || currentCondition === "Difficulty breathing"
                ? "Critical"
                : "Serious",
            ...(req.file ? {reportPdfUrl:(await uploadFile(req.file)).url} : {})
        });
        activeEmergency.caseId = `JAN-EMG-${activeEmergency._id.toString().toUpperCase()}`;
        activeEmergency.statusHistory = [{status:"Incoming"}];
        const emergency = await activeEmergency.save();
        
        return res.status(201).json({
            success:true,
            message:"Emergency created successfully",
            emergency:{
                caseId:emergency.caseId,
                status:emergency.status,
                statusHistory:emergency.statusHistory,
                selectedHospitalId:emergency.selectedHospitalId,
                selectedHospitalName:emergency.selectedHospitalName,
                requiredDepartment:emergency.requiredDepartment,
                requiredSpecialization:emergency.requiredSpecialization,
                severity:emergency.severity
            }
        })

    }catch(error){
        console.error(error);
        if(error.code === 11000){
            return res.status(409).json({success:false,message:"You already have an active emergency case"});
        }
        return res.status(500).json({
            success:false,
            message:"Could not create the emergency case"
        });
    }
}


async function findEmergencyHospitals(req, res) {
    return findHospitals(req, res, false);
}

async function findEmergencyHospitalsAnyDistrict(req, res) {
    return findHospitals(req, res, true);
}

async function findHospitals(req, res, anyDistrict) {
    let patientObjectId;

    try {
        patientObjectId = getPatientIdFromRequest(req);
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid token"
        });
    }

    if (!patientObjectId) {
        return res.status(401).json({
            success: false,
            message: "Refresh token not found"
        });
    }

    try {
        const patient = await patientModel
            .findById(patientObjectId)
            .select("address")
            .lean();

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        const district = String(
            patient.address?.district || ""
        ).trim();

        if (!anyDistrict && !district) {
            return res.status(400).json({
                success: false,
                message: "Add your district to find nearby hospitals"
            });
        }

        const { symptom, otherSymptom } = req.body || {};

        if (!symptom) {
            return res.status(400).json({
                success: false,
                message: "Please select an emergency symptom"
            });
        }

        const escapedDistrict = district.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        const hospitals = await hospitalModel.find({
            emergencyServices: {
                $exists: true,
                $ne: []
            },

            ...(anyDistrict
                ? {}
                : {
                    "address.district": new RegExp(
                        `^${escapedDistrict}$`,
                        "i"
                    )
                })
        }).select(
            "hospitalName hospitalId address departments emergencyServices"
        ).lean();

        const preferredDepartment =
            resolveEmergencyDepartment(
                symptom,
                otherSymptom,
                [
                    ...new Set(
                        Object.values(SPECIALIZATION_MAP)
                            .flat()
                            .concat(["General Medicine"])
                    )
                ]
            ) || "Emergency Medicine";

        // Hospital ko department ke basis par remove nahi karenge
        const matches = hospitals.map(hospital => {

            const department =
                resolveEmergencyDepartment(
                    symptom,
                    otherSymptom,
                    hospital.departments || []
                );

            return {
                hospitalId: hospital._id.toString(),

                hospitalName: hospital.hospitalName,

                district:
                    hospital.address?.district || "",

                distanceKm: null,

                emergencyAvailable: true,

                bedAvailable: null,

                department:
                    department || "Emergency Medicine",

                specialist:
                    department
                        ? specialistForDepartment(department)
                        : "Emergency Physician",

                doctor: null,

                doctorAvailable: false
            };
        });

        // Same district ke hospitals pehle
        matches.sort((a, b) => {

            const aSameDistrict =
                a.district.trim().toLowerCase() ===
                district.toLowerCase();

            const bSameDistrict =
                b.district.trim().toLowerCase() ===
                district.toLowerCase();

            if (aSameDistrict && !bSameDistrict) {
                return -1;
            }

            if (!aSameDistrict && bSameDistrict) {
                return 1;
            }

            return a.hospitalName.localeCompare(
                b.hospitalName
            );
        });

        const limitedMatches =
            matches.slice(
                0,
                anyDistrict ? 10 : 5
            );

        return res.json({
            success: true,

            patientDistrict: district,

            department: preferredDepartment,

            specialist:
                specialistForDepartment(
                    preferredDepartment
                ),

            hospitals: limitedMatches,

            message:
                limitedMatches.length
                    ? ""
                    : "No hospital found in your district."
        });

    } catch (error) {

        console.error(
            "findHospitals error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Could not load nearby hospitals"
        });
    }
}
async function getActiveEmergency(req,res){
    let patientObjectId;
    try{
        patientObjectId = getPatientIdFromRequest(req);
    }catch(error){
        return res.status(401).json({success:false,message:"Invalid token"});
    }
    if(!patientObjectId){
        return res.status(401).json({success:false,message:"Refresh token not found"});
    }
    try{
        const patient = await patientModel.findById(patientObjectId).select("patientId").lean();
        if(!patient){
            return res.status(404).json({success:false,message:"Patient not found"});
        }
        const emergency = await emergencyModel.findOne({patientId:patient.patientId})
            .sort({createdAt:-1}).lean();
        if(!emergency){
            return res.json({success:true,emergency:null});
        }
        return res.json({success:true,emergency});
    }catch(error){
        console.error(error);
        return res.status(500).json({success:false,message:"Could not load the active emergency"});
    }
}

// show hospitals in patient district
async function getHospital(req,res){
    let patientObjectId;
    try{
        patientObjectId = getPatientIdFromRequest(req);
    }catch(error){
        return res.status(401).json({success:false,message:"Invalid token"});
    }
    if(!patientObjectId){
        return res.status(401).json({
            success:false,
            message:"refresh token not found"
        });
    }
    try{
        const patient = await patientModel.findById(patientObjectId).select("address").lean();

        if(!patient){
            return res.status(404).json({
                success:false,
                message:"Patient address details not found"
            });
        }
        if(!patient.address?.district){
            return res.status(400).json({
                success:false,
                message:"Add your district to find nearby hospitals"
            });
        }
        const hospitals = await hospitalModel.find({"address.district":patient.address?.district})
            .select("-password")
            .lean();
        return res.json({success:true,hospitals});
    }catch(error){
        console.error(error);
        return res.status(500).json({
            success:false,
            message:"Could not load nearby hospitals"
        });
    }
}


// upload medical history
async function uploadMedicalHistory(req, res) {

    const reportPdf = req.file;

    const {
        title,
        hospitalName,
        hospitalLocation,
        department,
        doctor,
        year
    } = req.body;

    let patientObjectId;

    try {

        // 🔐 Get patient ID from refresh token
        patientObjectId = getPatientIdFromRequest(req);

        console.log("🔍 Medical History patient ID:", patientObjectId);

        if (!patientObjectId) {
            return res.status(401).json({
                success: false,
                message: "Patient authentication required"
            });
        }

        // 📄 Check uploaded PDF
        if (!reportPdf || !title) {
            return res.status(400).json({
                success: false,
                message: "Title and PDF are required"
            });
        }

        // 👤 Find patient
        const patient = await patientModel.findById(patientObjectId);

        console.log(
            "🔍 Patient found:",
            patient ? patient._id.toString() : "NOT FOUND"
        );

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        // ☁️ Upload PDF
        const result = await uploadFile(reportPdf);

        // 📝 Create medical history object
        const medicalHistory = {
            reportPdfUrl: result.url,
            title,
            hospitalName,
            hospitalLocation,
            department,
            doctor,
            year: year ? Number(year) : undefined,
            fileName: reportPdf.originalname,
            fileSize: reportPdf.size,
            uploadedAt: new Date()
        };

        // 🏥 Existing medical history
        let history = patient.medicalHistory;

        // Old database value may be "[]"
        if (typeof history === "string") {
            try {
                history = JSON.parse(history);
            } catch (error) {
                history = [];
            }
        }

        // Make sure it is an array
        if (!Array.isArray(history)) {
            history = [];
        }

        // ➕ Add new record
        await patientModel.findByIdAndUpdate(
    patientObjectId,
    {
        $set: {
            medicalHistory: history
        }
    },
   {
    returnDocument: "after",
    runValidators: false
}
);

        return res.status(201).json({
            success: true,
            message: "Medical history added successfully",
            medicalHistory:
                patient.medicalHistory[
                    patient.medicalHistory.length - 1
                ]
        });

    } catch (error) {

        console.error("❌ MEDICAL HISTORY UPLOAD ERROR:");
        console.error(error);

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Could not upload the medical document"
        });
    }
}
//getMedicalHistory(VK)
async function getMedicalHistory(req, res) {

    let patientObjectId;

    try {
        patientObjectId = getPatientIdFromRequest(req);
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid token"
        });
    }

    if (!patientObjectId) {
        return res.status(401).json({
            success: false,
            message: "Refresh token not found"
        });
    }

    try {

        const patient = await patientModel
            .findById(patientObjectId)
            .select("medicalHistory")
            .lean();

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        return res.json({
            success: true,
            medicalHistory: patient.medicalHistory || []
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch medical history"
        });
    }
}
module.exports = {
    getHospital,
    findEmergencyHospitals,
    findEmergencyHospitalsAnyDistrict,
    getActiveEmergency,
    createEmergency,
    uploadMedicalHistory,
    uploadMedicalHistory,
    getMedicalHistory
};