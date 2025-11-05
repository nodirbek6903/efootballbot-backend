const mongoose = require("mongoose")

const playerSchema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    tournament:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Tournament",
        required:true
    },
    team:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Team",
        required:true
    },
    joinedAt:{
        type:Date,
        default:Date.now
    }
});

module.exports = mongoose.model("Player",playerSchema)