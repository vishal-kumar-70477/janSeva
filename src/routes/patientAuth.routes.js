const express = require("express");
const patientAuthRouter = express.Router();
const upload = require("../middlewares/upload.middleware");
// require controller functions
const patientAuthController = require("../controllers/patientAuth.controller");


// routes
patientAuthRouter.get("/login",patientAuthController.renderPatientDashboard);

patientAuthRouter.post("/register-patient",upload.single("profilePhoto"),patientAuthController.registerPatient);

patientAuthRouter.post("/login",patientAuthController.login);
patientAuthRouter.post("/logout",patientAuthController.logout);
module.exports=patientAuthRouter;