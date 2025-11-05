const mongoose = require("mongoose")

const adminInviteSchema = new mongoose.Schema({
    createdBy:{
        type:mongoose.Schema.Types.ObjectId,
         ref:"User",
         required:true
    },
    token:{
        type:String,
        requird:true,
        unique:true
    },
    used:{
        type:Boolean,
        default:false
    },
    createdAt:{
        type:Date,
        default:Date.now
    },
    expiresAt:{
        type:Date,
        default: Date.now() + 1000 * 60 * 60
    }
})

adminInviteSchema.index({expiresAt: 1}, {expireAfterSeconds: 0})

module.exports = mongoose.model("AdminInvite",adminInviteSchema)