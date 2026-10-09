const mongoose = require("mongoose")

const medicalHistorySchema = new mongoose.Schema({
    patientId:{
        type:String
    },
    medicalHistory:[{
       
        reportPdfUrl:{
            type:String
        },
        title:{
            type:String
        },
        hospitalName:{
            type:String
        },
        hospitalLocation:{
            type:String
        },
        department:{
            type:String,
            enum:['General Medicine','Cardiology','Neurology','Orthopedics','Pediatrics','Dermatology','Surgery','Pulmonology','ENT','Ophthalmology','Gynecology','Emergency Medicine','Other'],
            default:"Other"
        },
        doctor:{
            type:String
        },
        year:{
            type:Number
        },
        fileName:{
            type:String
        },
        fileSize:{
            type:Number
        },
        uploadedAt:{
            type:Date,
            default:Date.now
        }
    }]
    
},{
    timestamps:true
});

const medicalHistoryModel = mongoose.model("medical history",medicalHistorySchema);

module.exports = medicalHistoryModel