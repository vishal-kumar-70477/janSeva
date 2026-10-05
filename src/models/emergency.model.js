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
