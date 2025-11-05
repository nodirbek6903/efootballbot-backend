const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema({
  tournament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tournament",
    required: true,
  },
  teamA: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
  teamB: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
  groupStage: { type: Boolean, default: true },
  stage: {
    type: String,
    enum: ["group", "round16", "quarter", "semi", "final"],
    default: "group",
  },
  scoreA: { type: Number, default: 0 },
  scoreB: { type: Number, default: 0 },
  winner: { type: mongoose.Schema.Types.ObjectId, ref: "Team" },
  playedAt: { type: Date },
});

module.exports = mongoose.model("Match",matchSchema)
