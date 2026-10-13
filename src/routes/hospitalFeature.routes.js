const express = require("express");

const hospitalFeatureRoter = express.Router();


const hospitalFeatureController = require("../controllers/hospitalFeature.controller");
const hospitalAuthController = require("../controllers/hospitalAuth.controller");

hospitalFeatureRoter.use(hospitalAuthController.authenticateHospital);
hospitalFeatureRoter.post("/filterDoctor",hospitalFeatureController.filterDoctor);
hospitalFeatureRoter.post("/assignDoctor/:caseId/:doctorId",hospitalFeatureController.assignDoctor);





module.exports = hospitalFeatureRoter