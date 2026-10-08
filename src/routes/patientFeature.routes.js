const express = require("express");
const patientFeatureRouter = express.Router();
const patientFeatureController = require("../controllers/patientFeature.controller");  
const upload = require("../middlewares/upload.middleware");

patientFeatureRouter.get("/getHospitals",patientFeatureController.getHospital);
patientFeatureRouter.post("/findEmergencyHospitals",patientFeatureController.findEmergencyHospitals);
patientFeatureRouter.post("/findEmergencyHospitalsAnyDistrict",patientFeatureController.findEmergencyHospitalsAnyDistrict);
patientFeatureRouter.get("/emergency/active",patientFeatureController.getActiveEmergency);
patientFeatureRouter.post("/createEmergency",upload.single("reportPdf"),patientFeatureController.createEmergency);
patientFeatureRouter.post("/uploadMedicalHistory",upload.single("reportPdf"),patientFeatureController.uploadMedicalHistory)
// patientFeatureRouter.post("/updateProfile",patientFeatureController.updateProfile);
patientFeatureRouter.get( "/medicalHistory", patientFeatureController.getMedicalHistory);
   
   



module.exports = patientFeatureRouter;