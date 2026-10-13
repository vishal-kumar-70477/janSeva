const express = require("express")
const multer = require("multer")

const doctorFeatureRouter = express.Router();
const hospitalAuthController = require("../controllers/hospitalAuth.controller");
const doctorFeatureController = require("../controllers/doctorFeature.controller");
const validateToken = require("../middlewares/auth.middleware");
const uploadDoctorPhoto = multer({
    storage:multer.memoryStorage(),
    limits:{fileSize:2 * 1024 * 1024}
}).single("profilePhoto");

function handleDoctorPhotoUpload(req,res,next){
    uploadDoctorPhoto(req,res,error => {
        if(error instanceof multer.MulterError){
            return res.status(400).json({
                success:false,
                message:error.code === "LIMIT_FILE_SIZE"
                    ? "Photo must be 2MB or smaller."
                    : "Could not process photo upload."
            });
        }
        if(error){
            return next(error);
        }
        return next();
    });
}

function requireDoctor(req,res,next){
    if(!req.user || req.user.role !== "doctor"){
        return res.status(403).json({
            success:false,
            message:"Only doctors can access emergency assignments."
        });
    }
    return next();
}

doctorFeatureRouter.get(
    "/getDoctors",
    hospitalAuthController.authenticateHospital,
    doctorFeatureController.getDoctors
);
doctorFeatureRouter.post(
    "/createDoctor",
    hospitalAuthController.authenticateHospital,
    doctorFeatureController.createDoctor
);
doctorFeatureRouter.patch(
    "/doctors/:doctorId",
    hospitalAuthController.authenticateHospital,
    handleDoctorPhotoUpload,
    doctorFeatureController.updateDoctor
);

doctorFeatureRouter.get(
    "/emergency-cases",
    validateToken,
    requireDoctor,
    doctorFeatureController.getAssignedEmergencies
);

doctorFeatureRouter.get(
    "/emergency-cases/:caseId",
    validateToken,
    requireDoctor,
    doctorFeatureController.getAssignedEmergencyCase
);

doctorFeatureRouter.get(
    "/emergency-cases/:caseId/medical-history",
    validateToken,
    requireDoctor,
    doctorFeatureController.getEmergencyMedicalHistory
);

doctorFeatureRouter.get(
    "/emergency-cases/:caseId/medical-history/:documentIndex",
    validateToken,
    requireDoctor,
    doctorFeatureController.getEmergencyMedicalDocument
);

doctorFeatureRouter.patch(
    "/emergency-cases/:caseId/confirm",
    validateToken,
    requireDoctor,
    doctorFeatureController.confirmEmergencyAssignment
);

doctorFeatureRouter.patch(
    "/emergency-cases/:caseId/decline",
    validateToken,
    requireDoctor,
    doctorFeatureController.declineEmergencyAssignment
);

doctorFeatureRouter.patch(
    "/emergency-cases/:caseId/complete",
    validateToken,
    requireDoctor,
    doctorFeatureController.completeEmergencyCase
);

module.exports = doctorFeatureRouter;
