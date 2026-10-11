const express = require("express")
const multer = require("multer")

const doctorFeatureRouter = express.Router();
const hospitalAuthController = require("../controllers/hospitalAuth.controller");
const doctorFeatureController = require("../controllers/doctorFeature.controller");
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

module.exports = doctorFeatureRouter;
