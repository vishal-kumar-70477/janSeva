const mongoose = require("mongoose");

const emergencyStatuses = [
    "Incoming",
    "Hospital Accepted",
    "Doctor Assigned",
    "Preparing",
    "Patient Arriving",
    "Under Care",
    "Completed"
];

const emergencyMedicalHistorySchema = new mongoose.Schema({
    bloodGroup:String,
    allergies:String,
    existingConditions:String,
    currentMedications:String,
    additionalInfo:String,
    emergencyContact:{
        fullName:String,
        mobNo:String,
        relationship:String,
        email:String
    },
    documents:[{
        medicalRecordId:String,
        title:String,
        hospitalName:String,
        hospitalLocation:String,
        department:String,
        doctor:String,
        year:Number,
        fileName:String,
        fileSize:Number,
        hasDocument:Boolean,
        uploadedAt:Date
    }]
},{_id:false});

const emergencySchema = new mongoose.Schema({
    caseId:{
        type:String,
        required:true,
        unique:true
    },
    patientId:{
        type:String,
        required:true,
        index:true
    },
    activePatientId:{
        type:String,
        unique:true,
        sparse:true
    },
    selectedHospitalId:{
        type:String,
        required:true,
        index:true
    },
    selectedHospitalName:{
        type:String,
        required:true,
        trim:true
    },
    requiredDepartment:{
        type:String,
        required:true,
        trim:true
    },
    requiredSpecialization:{
        type:String,
        required:true,
        trim:true
    },
    otherSymptom:{
        type:String,
        trim:true
    },
    whatHappened:{
        type:String,
        required:true,
        trim:true
    },
    currentSymptoms:{
        type:String,
        required:true,
        trim:true
    },
    whenDidItStart:{
        type:String,
        required:true,
        trim:true
    },
    currentCondition:{
        type:String,
        required:true,
        trim:true
    },
    reportPdfUrl:{
        type:String,
        trim:true
    },
    patientMedicalHistory:{
        type:emergencyMedicalHistorySchema,
        default:null
    },
    severity:{
        type:String,
        enum:["Critical","Serious","Stable"],
        default:"Serious"
    },
    status:{
        type:String,
        enum:emergencyStatuses,
        default:"Incoming",
        index:true
    },
    statusHistory:[{
        status:{
            type:String,
            enum:emergencyStatuses,
            required:true
        },
        at:{
            type:Date,
            default:Date.now
        }
    }]
},{
    timestamps:true
});

module.exports = mongoose.model("Emergency",emergencySchema);
