const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
    telegramId:{
        type:String,
        required:true,
        unique:true
    },
    username:{
        type:String,
    },
    role:{
        type:String,
        enum:["superadmin","admin","player"],
        default:"player"
    },
    isActive:{
        type:Boolean,
        default:true,
    },
    suscriptionExpiresAt:{
        type:Date
    },
    createdAt:{
        type:Date,default:Date.now
    }
})

module.exports = mongoose.model("User",userSchema)