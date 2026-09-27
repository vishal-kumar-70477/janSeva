const express = require("express");
const emtAuthRouter = express.Router();
const emtAuthController = require("../controllers/emtAuth.controller");

// emt auth routes
emtAuthRouter.post("/register-emt",emtAuthController.registerEmt);
emtAuthRouter.post("/login-emt",emtAuthController.loginEmt);












module.exports = emtAuthRouter;