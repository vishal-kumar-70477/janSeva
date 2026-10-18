const patientModel = require("../models/patient.model");
const jwt = require("jsonwebtoken");
const {uploadFile} = require("../Services/storage.service")
const hospitalModel = require("../models/hospital.model");
const emergencyModel = require("../models/emergency.model");
const assignModel = require("../models/assign.model");
const doctorEmergencyModel = require("../models/doctorEmergency.model");
const config = require("../config/config");
const {Types} = require("mongoose");
const medicalHistoryModel= require("../models/medicalHistory.model")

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
// vishal
function getPatientIdFromRequest(req){
    const refreshToken = req.cookies.refreshToken;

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
        const historyDocument = await medicalHistoryModel.findOne({patientId:patient.patientId})
            .select("medicalHistory").lean();
        const patientMedicalHistory = {
            bloodGroup:patient.bloodGroup || "",
            allergies:patient.allergies || "",
            existingConditions:patient.medicalConditions || "",
            currentMedications:patient.medications || "",
            additionalInfo:patient.additionalInfo || "",
            emergencyContact:patient.emergencyContact ? {
                fullName:patient.emergencyContact.fullName || "",
                mobNo:patient.emergencyContact.mobNo || "",
                relationship:patient.emergencyContact.relationship || "",
                email:patient.emergencyContact.email || ""
            } : null,
            documents:(historyDocument?.medicalHistory || []).map(record => ({
                medicalRecordId:String(record._id),
                title:record.title || "",
                hospitalName:record.hospitalName || "",
                hospitalLocation:record.hospitalLocation || "",
                department:record.department || "",
                doctor:record.doctor || "",
                year:record.year || null,
                fileName:record.fileName || "",
                fileSize:record.fileSize || 0,
                hasDocument:Boolean(record.reportPdfUrl),
                uploadedAt:record.uploadedAt || null
            }))
        };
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
            patientMedicalHistory,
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
        const city = String(
            patient.address?.city || ""
        ).trim();

        if (!anyDistrict && !district && !city) {
            return res.status(400).json({
                success: false,
                message: "Add your city or district to find nearby hospitals"
            });
        }

        const { symptom, otherSymptom } = req.body || {};

        if (!symptom) {
            return res.status(400).json({
                success: false,
                message: "Please select an emergency symptom"
            });
        }

        const locations = [...new Set([district, city].filter(Boolean))];
        const locationMatches = locations.flatMap(location => {
            const escapedLocation = location.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );
            const exactLocation = new RegExp(`^${escapedLocation}$`, "i");
            return [
                {"address.district": exactLocation},
                {"address.city": exactLocation}
            ];
        });

        const hospitals = await hospitalModel.find({
            emergencyServices: {
                $exists: true,
                $ne: []
            },

            ...(anyDistrict
                ? {}
                : {$or: locationMatches})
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
                    hospital.address?.district || hospital.address?.city || "",

                city:
                    hospital.address?.city || "",

                location: [
                    hospital.address?.city,
                    hospital.address?.state
                ].filter(Boolean).join(", "),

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

            const aSameArea = [a.district, a.city].some(location =>
                locations.some(target => location.trim().toLowerCase() === target.toLowerCase())
            );
            const bSameArea = [b.district, b.city].some(location =>
                locations.some(target => location.trim().toLowerCase() === target.toLowerCase())
            );

            if (aSameArea && !bSameArea) {
                return -1;
            }

            if (!aSameArea && bSameArea) {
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
        const assignment = await doctorEmergencyModel.findOne({caseId:emergency.caseId})
            .select("caseId doctorId doctorDetails assignmentDate createdAt status acceptedAt confirmedAt declinedAt completedAt").lean()
            || await assignModel.findOne({caseId:emergency.caseId})
                .select("caseId doctorId doctorDetails assignmentDate createdAt status acceptedAt confirmedAt declinedAt completedAt").lean();
        return res.json({
            success:true,
            emergency:{
                ...emergency,
                assignment:assignment ? {
                    caseId:assignment.caseId,
                    doctorId:String(assignment.doctorId),
                    doctorDetails:assignment.doctorDetails,
                    assignmentDate:assignment.assignmentDate,
                    status:assignment.status || "Doctor Assigned",
                    assignedAt:assignment.createdAt,
                    confirmedAt:assignment.confirmedAt || assignment.acceptedAt || null,
                    acceptedAt:assignment.acceptedAt || null,
                    completedAt:assignment.completedAt || null
                } : null
            }
        });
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
    try {
        const patientId = req.user?.id;
        const reportPdf = req.file;
        const {title, hospitalName, hospitalLocation, department, doctor, year} = req.body;

        if (!patientId) {
            return res.status(401).json({
                success: false,
                message: "Please log in again."
            });
        }

        if (!reportPdf || !title || !hospitalName || !year) {
            return res.status(400).json({
                success: false,
                message: "Please provide a title, hospital, year and PDF file."
            });
        }

        const patient = await patientModel.findById(patientId).select("patientId");
        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        const uploadedFile = await uploadFile(reportPdf);
        const historyRecord = {
            reportPdfUrl: uploadedFile.url,
            title,
            hospitalName,
            hospitalLocation,
            department,
            doctor,
            year: Number(year),
            fileName: reportPdf.originalname,
            fileSize: reportPdf.size,
            uploadedAt: new Date()
        };

        const historyDocument = await medicalHistoryModel.findOneAndUpdate(
            {patientId: patient.patientId},
            {$push: {medicalHistory: historyRecord}},
            {new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true}
        );
        const savedRecord = historyDocument.medicalHistory[historyDocument.medicalHistory.length - 1];

        return res.status(201).json({
            success: true,
            message: "Medical history uploaded successfully.",
            medicalHistory: savedRecord
        });
    } catch (error) {
        console.error("UPLOAD MEDICAL HISTORY ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Could not upload medical history."
        });
    }
}
//getMedicalHistory(VK)
async function getMedicalHistory(req, res) {

    const patientObjectId = req.user?.id;
    if (!patientObjectId) {
        return res.status(401).json({
            success: false,
            message: "Refresh token not found"
        });
    }

    try {

        const patient = await patientModel
            .findById(patientObjectId)
            .select("patientId");

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        const historyDocument = await medicalHistoryModel
            .findOne({patientId: patient.patientId})
            .lean();

        return res.json({
            success: true,
            medicalHistory: historyDocument?.medicalHistory || []
        });

    } catch (error) {

        console.error("GET MEDICAL HISTORY ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch medical history"
        });
    }
}
// edit profile

async function editProfile(req, res) {
  try {
    const patientId = getPatientIdFromRequest(req);

    if (!patientId) {
      return res.status(401).json({
        success: false,
        message: "Please log in again."
      });
    }

    const body = req.body || {};
    const allowedFields = [
      "fullName",
      "dateOfBirth",
      "gender",
      "mobNo",
      "email",
      "bloodGroup",
      "allergies",
      "medicalConditions",
      "medications"
    ];

    const updateData = {};

    if (body.dob !== undefined) {
      updateData.dateOfBirth = body.dob;
    }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    for (const field of [
      "street", "city", "state", "pin"
    ]) {
      if (body.address?.[field] !== undefined) {
        const modelField = field === "pin" ? "pincode" : field;
        updateData[`address.${modelField}`] = body.address[field];
      }
    }

    for (const field of [
      "fullName", "relationship", "mobNo", "email"
    ]) {
      if (body.emergencyContact?.[field] !== undefined) {
        updateData[`emergencyContact.${field}`] =
          body.emergencyContact[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No profile fields provided."
      });
    }

    const patient = await patientModel.findByIdAndUpdate(
      patientId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully."
    });
  } catch (error) {
    console.error("UPDATE PROFILE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not update profile."
    });
  }
}

async function uploadProfilePhoto(req, res) {
  try {
    const patientId = getPatientIdFromRequest(req);

    if (!patientId) {
      return res.status(401).json({
        success: false,
        message: "Please log in again."
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a photo."
      });
    }

    // Allow only image files
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "Only JPG, PNG and WebP images are allowed."
      });
    }

    const patient = await patientModel.findByIdAndUpdate(
      patientId,
      {
        $set: {
          "profilePhoto.data": req.file.buffer,
          "profilePhoto.contentType": req.file.mimetype,
          "profilePhoto.updatedAt": new Date()
        }
      },
      { new: true, runValidators: true }
    ).select("_id");

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile photo uploaded successfully.",
      profilePhotoUrl: "/janseva/patient-feature/profilePhoto"
    });

  } catch (error) {
    console.error("UPLOAD PHOTO ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not upload photo."
    });
  }
}


async function getProfilePhoto(req, res) {
  try {
    const patientId = getPatientIdFromRequest(req);

    if (!patientId) {
      return res.sendStatus(401);
    }

    const patient = await patientModel
      .findById(patientId)
      .select("profilePhoto")
      .exec();

    if (!patient?.profilePhoto?.data) {
      return res.sendStatus(404);
    }

    const photoData = patient.profilePhoto.data;
    const photoBuffer = Buffer.isBuffer(photoData)
      ? photoData
      : Buffer.from(photoData.buffer || photoData.value(true));

    res.set("Content-Type", patient.profilePhoto.contentType || "application/octet-stream");
    res.set("Cache-Control", "private, no-store");

    return res.send(photoBuffer);

  } catch (error) {
    console.error("GET PHOTO ERROR:", error);
    return res.sendStatus(500);
  }
}


async function deleteProfilePhoto(req, res) {
  try {
    const patientId = getPatientIdFromRequest(req);

    if (!patientId) {
      return res.status(401).json({
        success: false,
        message: "Please log in again."
      });
    }

    const patient = await patientModel.findByIdAndUpdate(
      patientId,
      { $unset: { profilePhoto: 1 } },
      { new: true }
    ).select("_id");

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile photo removed successfully."
    });

  } catch (error) {
    console.error("DELETE PHOTO ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not remove photo."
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
  getMedicalHistory,
  editProfile,

  // Profile photo
  uploadProfilePhoto,
  getProfilePhoto,
  deleteProfilePhoto
};