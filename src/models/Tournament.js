const mongoose = require("mongoose")

const tournamentSchema = new mongoose.Schema({
    name:{type:String,required:true},
    createdBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    teamCount:{
        type:Number,
        required:true
    },
    playersPerTeam:{
        type:Number,
        required:true
    },
    status:{
        type:String,
        enum:["pending","active","completed"],
        default:"pending"
    },
    startDate:{
        type:Date
    },
    endDate:{
        type:Date
    },
    createdAt:{
        type:Date,
        default:Date.now
    }
})

module.exports = mongoose.model("Tournament",tournamentSchema)