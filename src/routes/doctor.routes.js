const express = require("express")

const doctorAuthRouter = express.Router()

const doctorAuthController = require("../controllers/doctorAuth.controller");


doctorAuthRouter.post("/register",doctorAuthController.doctorRegister);

doctorAuthRouter.post("/login",doctorAuthController.doctorLogin);


doctorAuthRouter.get("/doctorDash",doctorAuthController.renderDoctorDashboard);


module.exports = doctorAuthRouter;