const emtModel = require("../models/emt.model")
const jwt = require("jsonwebtoken");
const argon2 = require("argon2");
const config = require("../config/config");
const counterModel = require("../models/counter.model");
const registaryModel = require("../models/centralRegistry.model");
const registryModel = require("../models/centralRegistry.model");

// emt register api
async function registerEmt(req,res){
    const{employeeId,fullName,mobNo,email,password,dateOfBirth,qualification,experienceYears,bloodGroup} = req.body;

    if(!fullName || !mobNo || !email || !dateOfBirth || !qualification ||!experienceYears){
        return res.status(401).json({
            success:false,
            message:"Please fill mandatory fields"
        });
    }

    const isEmtExist = await emtModel.findOne({
        $or:[{email},{mobNo}]
    })

    if(isEmtExist){
        return res.status(409).json({
            success:false,
            message:"Emt alredy exist"
        })
    }

    const counter = await counterModel.findOneAndUpdate({_id:"emt"},
            {$inc:{sequence:1}},{
                new:true,
                upsert:true
            }
    );

    const emtId = `EMT${new Date().getFullYear()}${String(counter.sequence).padStart(6,"0")}`;

    const hashPassword = await argon2.hash(password,{
        type:argon2.argon2id
    });

    const emt = await emtModel.create({
        emtId,
        employeeId,
        fullName,
        mobNo,
        email,
        password:hashPassword,
        dateOfBirth,
        qualification,
        experienceYears,
        bloodGroup
    });

    const accessToken = jwt.sign({
        id:emt._id,
        role:emt.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"15m"
    });

    const refreshToken = jwt.sign({
        id:emt._id,
        role:emt.role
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
        message:"Emt register successfully",
        accessToken,
        emtId
    });


}

// emt login api
async function loginEmt(req,res){
    const {employeeId,mobNo,password} = req.body;

    const emt = await emtModel.findOne({employeeId,mobNo});

    if(!emt){
        return res.status(401).json({
            success:false,
            message:"emt not found"
        })
    }

    const isPasswordValid = await argon2.verify(emt.password,password);

    if(!isPasswordValid){
        return res.status(401).json({
            success:false,
            message:"Incorrect Password"
        });
    }

    const accessToken = jwt.sign({
        id:emt._id,
        role:emt.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"15m"
    });

    const refreshToken = jwt.sign({
        id:emt._id,
        role:emt.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:true,
        sameSite:"Strict",
        maxAge:7*24*60*60*1000
    });

    return res.status(200).json({
        success:true,
        message:"Logged In Successfully",
        accessToken

    });

}












module.exports = {registerEmt,loginEmt};