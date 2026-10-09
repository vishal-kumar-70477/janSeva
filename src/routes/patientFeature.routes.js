const express = require("express");
const patientFeatureRouter = express.Router();
const patientFeatureController = require("../controllers/patientFeature.controller");  
const validateToken = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");
patientFeatureRouter.get("/getHospitals",patientFeatureController.getHospital);
patientFeatureRouter.post("/findEmergencyHospitals",patientFeatureController.findEmergencyHospitals);
patientFeatureRouter.post("/findEmergencyHospitalsAnyDistrict",patientFeatureController.findEmergencyHospitalsAnyDistrict);
patientFeatureRouter.get("/emergency/active",patientFeatureController.getActiveEmergency);
patientFeatureRouter.post("/createEmergency",upload.single("reportPdf"),patientFeatureController.createEmergency);
patientFeatureRouter.post("/uploadMedicalHistory",validateToken,upload.single("reportPdf"),patientFeatureController.uploadMedicalHistory)
patientFeatureRouter.get("/getMedicalHistory",validateToken,patientFeatureController.getMedicalHistory);
patientFeatureRouter.post("/updateProfile",patientFeatureController.editProfile);
patientFeatureRouter.post(
  "/profilePhoto",
  upload.single("profilePhoto"),
  patientFeatureController.uploadProfilePhoto
);

patientFeatureRouter.get(
  "/profilePhoto",
  patientFeatureController.getProfilePhoto
);

patientFeatureRouter.delete(
  "/profilePhoto",
  patientFeatureController.deleteProfilePhoto
);
   
   



module.exports = patientFeatureRouter;