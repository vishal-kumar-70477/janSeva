const mongoose = require("mongoose");

const emtSchema = new mongoose.Schema(
  {
    emtId:{
      type:String,
      unique:true
    },
    employeeId: {
      type: String,
      required: [true,"employee id is required"],
      unique: true,
      trim: true
    },


    fullName: {
      type: String,
      required: [true,"full name is required"],
      trim: true
    },

    mobNo: {
      type: String,
      required: [true,"mobile no is required"],
      unique: true
    },

    email: {
      type: String,
      match:/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      required: [true,"email is required"],
      unique: true,
      lowercase: true,
      trim: true
    },
    password:{
      type:String,
      required:[true,"password is required"]
    },

    dateOfBirth: {
      type: Date,
      required: true
    },

    qualification: {
      type: String,
      required: [true,"qualification detail is required"],
      trim: true
    },
    experienceYears: {
      type: Number,
      required: true,
      min: 0
    },

    bloodGroup: {
      type: String,
      enum: [
        "A+",
        "A-",
        "B+",
        "B-",
        "AB+",
        "AB-",
        "O+",
        "O-",
        "not known"
      ],
      default:"not known"
    },
    role:{
      type:String,
      default:"emt"
    }
  },{
    timestamps:true
  });



const emtModel = mongoose.model("EMT", emtSchema);

module.exports = emtModel;