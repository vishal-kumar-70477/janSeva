const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
    {
        sessionId:{
            type:String,
            required:true,
            unique:true,
            index:true
        },
        userId:{
            type:mongoose.Schema.Types.ObjectId,
            required:true,
            index:true
        },
        role:{
            type:String,
            enum:["patient","doctor","hospital"],
            required:true
        },
        revoked:{
            type:Boolean,
            default:false,
            index:true
        },
        revokedAt:{
            type:Date,
            default:null
        },
        expiresAt:{
            type:Date,
            required:true
        }
    },
    {timestamps:true}
);

module.exports = mongoose.model("Session",sessionSchema,"sessions");
