const mongoose = require("mongoose");

const assignSchema = new mongoose.Schema({
    caseId:{
        type:String,
        trim:true
    },
    emergencyId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Emergency",
        required:true
    },
    patientId:{
        type:String,
        required:true
    },
    doctorId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"doctors",
        required:true
    },
    doctorDetails:{
        fullName:{type:String,required:true},
        department:{type:String,required:true},
        specialization:{type:String,required:true},
        qualification:{type:[String],default:[]},
        experienceYears:{type:Number,default:0},
        profileImage:{type:String,default:""}
    },
    emergencyDetails:{
        type:Object,
        required:true
    },
    assignmentDate:{
        type:String,
        required:true
    },
    status:{
        type:String,
        enum:["Doctor Assigned","Accepted","Declined","Completed"],
        default:"Doctor Assigned"
    },
    confirmedAt:{
        type:Date,
        default:null
    },
    acceptedAt:{
        type:Date,
        default:null
    },
    declinedAt:{
        type:Date,
        default:null
    },
    completedAt:{
        type:Date,
        default:null
    },
    statusHistory:[{
        status:{
            type:String,
            enum:["Doctor Assigned","Accepted","Declined","Completed"],
            required:true
        },
        at:{type:Date,default:Date.now},
        actorId:String,
        actorRole:String
    }]
},{
    timestamps:true
});

assignSchema.index({caseId:1},{unique:true,partialFilterExpression:{caseId:{$type:"string"}}});

const assignModel = mongoose.model("assigns",assignSchema);

module.exports = assignModel;
