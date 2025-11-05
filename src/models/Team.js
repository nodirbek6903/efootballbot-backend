const mongoose = require("mongoose")

const teamSchema = new mongoose.Schema({
    name: { type: String, required: true },
  tournament: { type: mongoose.Schema.Types.ObjectId, ref: "Tournament", required: true },
  players: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  group: { type: String }, // masalan "A", "B", "C"
  stats: {
    played: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    draws: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    goalsFor: { type: Number, default: 0 },
    goalsAgainst: { type: Number, default: 0 },
    points: { type: Number, default: 0 },
  }
})

module.exports = mongoose.model("Team",teamSchema)