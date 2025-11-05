const mongoose = require("mongoose")

const matchResultSchema = new mongoose.Schema({
    match:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Match",
        required:true,
    },
    submittedBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    teamA:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Team",
        required:true,
    },
    teamB:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Team",
        required:true
    },
    scoreA:{
        type:Number,
        required:true
    },
    scoreB:{
        type:Number,
        required:true
    },
    status:{
        type:String,
        enum:["pending","approved","conflict"],
        default:"pending"
    },
    confirmed:{
        type:Boolean,
        default:false
    },
    createdAt:{
        type:Date,
        default:Date.now
    }
})

module.exports = mongoose.model("MatchResult",matchResultSchema)