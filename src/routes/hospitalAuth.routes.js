const express = require("express");
const hospitalAuthRouter = express.Router();
const hospitalAuthController = require("../controllers/hospitalAuth.controller");

// hospital auth routes
hospitalAuthRouter.get("/dashboard", hospitalAuthController.renderHospitalDashboard);
0hospitalAuthRouter.get("/profile", hospitalAuthController.authenticateHospital, hospitalAuthController.getHospitalProfile);
hospitalAuthRouter.post("/register-hospital",hospitalAuthController.registerHospital);
hospitalAuthRouter.post("/login-hospital",hospitalAuthController.loginHospital);

module.exports = hospitalAuthRouter;