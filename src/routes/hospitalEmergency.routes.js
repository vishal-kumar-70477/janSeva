const express = require("express");
const hospitalEmergencyRouter = express.Router();
const hospitalAuthController = require("../controllers/hospitalAuth.controller");
const hospitalEmergencyController = require("../controllers/hospitalEmergency.controller");

hospitalEmergencyRouter.use(hospitalAuthController.authenticateHospital);
hospitalEmergencyRouter.get("/cases",hospitalEmergencyController.getCases);
hospitalEmergencyRouter.get("/cases/:caseId",hospitalEmergencyController.getCase);
hospitalEmergencyRouter.patch("/cases/:caseId/status",hospitalEmergencyController.updateCaseStatus);

module.exports = hospitalEmergencyRouter;
