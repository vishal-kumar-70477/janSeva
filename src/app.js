const express = require("express")
const cookieParser = require("cookie-parser")
const patientAuthRouter = require("./routes/patientAuth.routes");
const patientFeatureRouter = require("./routes/patientFeature.routes");
const patientAuthController = require("./controllers/patientAuth.controller");
const hospitalAuthRouter = require("./routes/hospitalAuth.routes");
const hospitalEmergencyRouter = require("./routes/hospitalEmergency.routes");
const emtAuthRouter = require("./routes/emtAuth.routes");

const path = require("path");
const app = express();
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(cookieParser());
app.use("/janseva/patient-auth",patientAuthRouter);
app.use("/janseva/patient-feature",patientFeatureRouter);
// use hospitals routes
app.use("/janseva/hospital/auth",hospitalAuthRouter);
app.use("/janseva/hospital/emergency",hospitalEmergencyRouter);



// use emt routes
app.use("/janseva/emt/auth",emtAuthRouter);
//viewa
app.set("view engine","ejs");
app.set("views", path.join(__dirname, "views"));

//public
app.use(express.static(path.join(__dirname, "public")));

app.use("/janseva/patient-auth", patientAuthRouter);

app.use("/janseva/patient-feature", patientFeatureRouter);

// use doctors routes
const doctorAuthRouter = require("./routes/doctor.routes");
app.use("/janseva/doctor/auth",doctorAuthRouter);

// use doctor feature routes
const doctorFeatureRouter = require("./routes/doctorFeature.routes");
app.use("/janseva/doctor/feature",doctorFeatureRouter);

// use hospital feature routes
const hospitalFeatureRouter = require("./routes/hospitalFeature.routes");
app.use("/janseva/hospital/feature",hospitalFeatureRouter);

app.get("/", (req,res)=>{
    res.render("dashboard/dashboard")

})

app.get("/janseva/patient/dashboard",patientAuthController.renderPatientDashboard);

module.exports = app;
