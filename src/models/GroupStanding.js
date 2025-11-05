const mongoose = require("mongoose")

const groupStandingSchema = new mongoose.Schema({
    tournament:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Tournament",
        required:true,
    },
    group:{
        type:String,required:true,
    },
    team:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Team",
        required:true
    },
    played:{
        type:Number,
        default:0,
    },
    wins:{
        type:Number,
        default:0
    },
    draws:{
        type:Number,
        default:0
    },
    losses:{
        type:Number,
        default:0
    },
    goalsFor:{
        type:Number,
        default:0
    },
    goalsAgainst:{
        type:Number,
        default:0
    },
    points:{
        type:Number,
        default:0
    }
})

module.exports = mongoose.model("GroupStanding", groupStandingSchema)