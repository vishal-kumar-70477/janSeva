const hospitalModel = require("../models/hospital.model")
const jwt = require("jsonwebtoken");
const argon2 = require("argon2");
const config = require("../config/config");
const counterModel = require("../models/counter.model");
const registaryModel = require("../models/centralRegistry.model");
const registryModel = require("../models/centralRegistry.model");

// hospital register api
async function registerHospital(req,res){
    const {password,hospitalName,registrationNo,address,ownership,contacts,emergencyServices,departments,ambulanceService} = req.body;

    if(!password || !hospitalName || !registrationNo || !address || !ownership || !contacts || !emergencyServices || !departments){
        return res.status(400).json({
            success:false,
            message:"Please fill all mandatory fields"
        });
    }

  const isHospitalExist = await hospitalModel.findOne({
    registrationNo
  })

    if(isHospitalExist){
        return res.status(409).json({
            success:false,
            message:"Hospital already registered"
        });
    }

    const hashPassword = await argon2.hash(password,{
        type:argon2.argon2id
    });

    const counter = await counterModel.findOneAndUpdate({_id:"hospital"},
            {$inc:{sequence:1}},{
                new:true,
                upsert:true
            }
    );
    const hospitalId = `HOS${new Date().getFullYear()}${String(counter.sequence).padStart(4,"0")}`;
    const hospital = await hospitalModel.create({
        hospitalId,
        password:hashPassword,
        hospitalName,
        registrationNo,
        address,
        ownership,
        contacts,
        emergencyServices,
        departments,
        ambulanceService

    });

    // access token
    const accessToken = jwt.sign({
        id:hospital._id,
        role:hospital.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"15m"
    });

    // refresh token
    const refreshToken = jwt.sign({
        id:hospital._id,
        role:hospital.role

    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:true,
        sameSite:"strict",
        maxAge:7*24*60*60*1000
    });

    return res.status(201).json({
        success:true,
        message:"Hospital Registered Successfully",
        hospitalId,
        accessToken

    });








}

// hospital login api
async function loginHospital(req,res){
    const {hospitalId,password} = req.body;
    const hospital = await hospitalModel.findOne({
        hospitalId
    });

    if(!hospital){
        return res.status(401).json({
            success:false,
            message:"Hospital not found"
        });
    }

    const isPasswordValid = await argon2.verify(hospital.password,password);

    if(!isPasswordValid){
        return res.status(401).json({
            success:false,
            message:"Incorrect Password"
        })
    }

    // access token
    const accessToken = jwt.sign({
        id:hospital._id,
        role:hospital.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"15m"
    });

    // refreshToken
    const refreshToken = jwt.sign({
        id:hospital._id,
        role:hospital.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:true,
        sameSite:"strict",
        maxAge:7*24*60*60*1000
    });

    return res.status(200).json({
        success:true,
        message:"LoggedIn successfully",
        accessToken
    })
}




module.exports = {registerHospital,loginHospital};