
const doctorModel = require("../models/doctor.model")
const config = require("../config/config") 
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")



async function doctorRegister(req,res){
  
    const {fullName,email,phone,gender,dateOfBirth,password,registrationNumber,qualification,specialization,department,experienceYears,hospital,availability,emergencyAvailable,consultationFee} = req.body


    const isDoctorExist = await doctorModel.findOne({
        email
    });

    if(isDoctorExist){
        return res.status(409).json({
            success:false,
            message:"Doctor already exist"
        })
    }
    const hashPassword = await bcrypt.hash(password,10)

    const doctor = await doctorModel.insertOne({
        fullName,
        email,
        phone,
        gender,
        dateOfBirth,
        password:hashPassword,
        registrationNumber,
        qualification,
        specialization,
        department,
        experienceYears,
        hospital,
        availability,
        emergencyAvailable,
        consultationFee

    });

    const refreshToken = jwt.sign({
        id:doctor._id,
        role:doctor.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:true,
        sameSite:"strict",
        maxAge:7*24*60*60*1000
    })

    return res.status(201).json({
        success:true,
        message:"Doctor register successfully"
    });




}


async function doctorLogin(req,res){
    const {identifiers,password} = req.body

    if(!identifiers){
        return res.status(400).json({
            success:false,
            message:"Email or mobile no is required"
        });
    }
    else if(!password){
        return res.status(400).json({
            success:false,
            message:"Password is required"
        })
    }

    const doctor = await doctorModel.findOne({
        $or:[{email:identifiers},{phone:identifiers}]
    });

    if(!doctor){
        return res.status(404).json({
            success:false,
            message:"Doctor not found"
        });
    }

    const isPasswordValid = await bcrypt.compare(password,doctor.password);

    if(!isPasswordValid){
        return res.status(401).json({
            success:false,
            message:"Incorrect Password"
        });
    }

    const refreshToken = jwt.sign({
        id:doctor._id,
        role:doctor.role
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
        message:"Doctor logged in successfully"
    })

}





module.exports = {doctorRegister,doctorLogin}