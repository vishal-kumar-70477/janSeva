const express = require("express");
const hospitalEmergencyRouter = express.Router();
const hospitalAuthController = require("../controllers/hospitalAuth.controller");
const hospitalEmergencyController = require("../controllers/hospitalEmergency.controller");

hospitalEmergencyRouter.use(hospitalAuthController.authenticateHospital);
hospitalEmergencyRouter.get("/cases",hospitalEmergencyController.getCases);
hospitalEmergencyRouter.get("/cases/:caseId",hospitalEmergencyController.getCase);
hospitalEmergencyRouter.patch("/cases/:caseId/status",hospitalEmergencyController.updateCaseStatus);
hospitalEmergencyRouter.patch("/cases/:caseId/arrival",hospitalEmergencyController.markPatientArrived);
hospitalEmergencyRouter.patch("/cases/:caseId/archive",hospitalEmergencyController.archiveCase);

module.exports = hospitalEmergencyRouter;
