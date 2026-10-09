const express = require("express")

const doctorAuthRouter = express.Router()

const doctorAuthController = require("../controllers/doctorAuth.controller");


doctorAuthRouter.post("/register",doctorAuthController.doctorRegister);

doctorAuthRouter.post("/login",doctorAuthController.doctorLogin);


// Doctor Dashboard page (frontend demo, sirf render karta hai)
doctorAuthRouter.get("/doctorDash", (req, res) => {
  res.render("doctor/doctorDash");
});


module.exports = doctorAuthRouter;