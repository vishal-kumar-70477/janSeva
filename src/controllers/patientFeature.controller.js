const patientModel = require("../models/patient.model");
const jwt = require("jsonwebtoken");
const {uploadFile} = require("../Services/storage.service")
const hospitalModel = require("../models/hospital.model");
const emergencyModel = require("../models/emergencyModel.model");
const config = require("../config/config");







// create emergency
async function createEmergency(req,res){
    const refreshToken = req.cookies.refreshToken;
    const {whatHappened,currentSymptoms,whenDidItStart,currentCondition} = req.body;
    
    if(!refreshToken){
        return res.status(401).json({
            success:false,
            message:"Refresh token not found"
        });
    }

    try{
        const decoded = jwt.verify(refreshToken,config.JWT_SECRET_KEY);
        const patient = await patientModel.findById(decoded.id);
        const isEmergencyExist = await emergencyModel.findOne({patientId:patient.patientId});
        if(isEmergencyExist){
            return res.status(409).json({
                success:false,
                message:"Emergency already created"
            })
        }
        const emergency = await emergencyModel.insertOne({
            patientId:patient.patientId,
            whatHappened,
            currentSymptoms,
            whenDidItStart,
            currentCondition

        });
        
        return res.status(200).json({
            success:true,
            message:"Emergency created successfully"
        })

    }catch(error){
        console.log(error);
        return res.status(401).json({
            success:false,
            message:"Invalid token"
        });
    }
}



// show hospitals in patient district 
async function getHospital(req,res){
    const refreshToken = req.cookies.refreshToken;
    if(!refreshToken){
        return res.status(401).json({
            success:false,
            message:"refresh token not found"
        });
    }
    try{
        const decoded = jwt.verify(refreshToken,config.JWT_SECRET_KEY);

        const patient = await patientModel.findOne({
            _id:decoded.id
        },{
            address:1,_id:0
        });

        if(!patient){
            return res.status(404).json({
                success:false,
                message:"Patient address details not found"
            });
        }
        const emergency = await emergencyModel.findById(patient._id);
        if(!emergency){
            return res.status(404).json({
                success:false,
                message:"No emergency found"
            });
        }
    
        const hospitals = await hospitalModel.find({"address.district":`${patient.address.district}`,emergencyServices:emergency.currentSymptoms});
        console.log(hospitals);





    }catch(error){
        return res.status(401).json({
            success:false,
            message:"Invalid token"
        });
    }
}


// upload medical history
async function uploadMedicalHistory(req,res){

    const reportPdf = req.file;
    const {title,hospitalName,hospitalLocation} = req.body;
    const refreshToken = req.cookies.refreshToken;
    if(!refreshToken){
        return res.status(401).json({
            success:false,
            message:"Refresh token not found"
        });
    }

    try{
        const decoded = jwt.verify(refreshToken,config.JWT_SECRET_KEY);
        const result = await uploadFile(reportPdf);
        const medicalHistory = {
            reportPdfUrl:result.url,
            title,
            hospitalName,
            hospitalLocation
        }
        const patient = await patientModel.findByIdAndUpdate(decoded.id,{
            $push:{
                medicalHistory
            }
        });

        return res.status(201).json({
            success:true,
            message:"Medical history added successfully"
        });


    }catch(error){
        console.log(error);

    }
}



module.exports = {getHospital,createEmergency,uploadMedicalHistory};