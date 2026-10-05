const express = require("express");
const patientFeatureRouter = express.Router();
const patientFeatureController = require("../controllers/patientFeature.controller");  
const upload = require("../middlewares/upload.middleware");

patientFeatureRouter.get("/getHospitals",patientFeatureController.getHospital);
patientFeatureRouter.post("/createEmergency",patientFeatureController.createEmergency);
patientFeatureRouter.post("/uploadMedicalHistory",upload.single("reportPdf"),patientFeatureController.uploadMedicalHistory)



module.exports = patientFeatureRouter;