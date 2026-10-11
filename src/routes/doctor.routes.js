const express = require("express")
const multer = require("multer")

const doctorAuthRouter = express.Router()

const doctorAuthController = require("../controllers/doctorAuth.controller");

const validateToken = require("../middlewares/auth.middleware");
const uploadDoctorPhoto = multer({
    storage:multer.memoryStorage(),
    limits:{fileSize:2 * 1024 * 1024}
}).single("profilePhoto");

function requireDoctor(req,res,next){
    if(!req.user || req.user.role !== "doctor"){
        return res.status(403).json({
            success:false,
            message:"Only doctors can update this photo."
        });
    }
    return next();
}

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

doctorAuthRouter.post("/register",validateToken,doctorAuthController.doctorRegister);

doctorAuthRouter.post("/login",doctorAuthController.doctorLogin);
doctorAuthRouter.post("/logout",doctorAuthController.doctorLogout);

doctorAuthRouter.post(
    "/profilePhoto",
    validateToken,
    requireDoctor,
    handleDoctorPhotoUpload,
    doctorAuthController.uploadProfilePhoto
);

doctorAuthRouter.get("/doctorDash",doctorAuthController.renderDoctorDashboard);


module.exports = doctorAuthRouter;