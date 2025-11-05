const Tournament = require("../models/Tournament")
const Team = require("../models/Team")
const Match = require("../models/Match");
const User = require("../models/User")

// 🏁 Turnir yaratish
const createTournament = async (req, res) => {
  try {
    const { name, teamCount, playersPerTeam } = req.body;
    const telegramId = req.headers["x-telegram-id"];

    // adminni topamiz
    const user = await User.findOne({ telegramId: String(telegramId) });
    if (!user) {
      return res.status(404).json({ success: false, message: "Foydalanuvchi topilmadi" });
    }

    const tournament = await Tournament.create({
      name,
      teamCount,
      playersPerTeam,
      createdBy: user._id, // ✅ to‘g‘ri foydalanuvchi ID
    });

    // avtomatik team yaratish
    const teams = [];
    for (let i = 1; i <= teamCount; i++) {
      teams.push({ name: `Team ${i}`, tournament: tournament._id });
    }
    await Team.insertMany(teams);

    res.status(201).json({ success: true, tournament });
  } catch (error) {
    console.error("Turnir yaratishda xatolik:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


// 📋 Faqat shu admin yaratgan turnirlarni olish
const getMyTournaments = async (req, res) => {
  try {
    const telegramId = req.headers["x-telegram-id"];
    if (!telegramId) return res.status(400).json({ success: false, message: "x-telegram-id header missing" });

    const admin = await User.findOne({ telegramId: String(telegramId), role: "admin" });
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin topilmadi yoki tizimga kirmagan." });
    }

    const tournaments = await Tournament.find({ createdBy: admin._id })
      .sort({ createdAt: -1 })
      .select("name teamCount playersPerTeam status createdAt");

    return res.json({ success: true, tournaments });
  } catch (error) {
    console.error("getMyTournaments xato:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


const getTournamentDetails = async (req,res) => { 
  try {
    const {tournamentId} = req.params
    const tournament = await Tournament.findById(tournamentId).populate("createdBy", "username telegramId role")

    if(!tournament){
      return res.status(404).json({success:false,message:"Turnir topilmadi"})
    }
    // shu turnir jamoalarini qoshamiz 
    const teams = await Team.find({tournament:tournamentId}).select("name group")

    res.status(200).json({
      success:true,
      tournament,
      teams
    })
  } catch (error) {
    console.error("❌ getTournamentDetails xatolik:", error);
    res.status(500).json({ success: false, message: error.message });
  }
}

// 🚀 Turnirni boshlash
const startTournament = async (req, res) => {
  try {
    const { id } = req.params;

    const tournament = await Tournament.findById(id);
    if (!tournament) {
      return res.status(404).json({ success: false, message: "Turnir topilmadi" });
    }

    const teams = await Team.find({ tournament: id }).populate("players", "username telegramId");
    if (teams.length === 0) {
      return res.status(400).json({ success: false, message: "Jamoalar topilmadi" });
    }

    const groupSize = 4;
    const groupLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    let groupIndex = 0;

    const groups = {};

    for (let i = 0; i < teams.length; i += groupSize) {
      const groupTeams = teams.slice(i, i + groupSize);
      const groupName = groupLetters[groupIndex++];
      groups[groupName] = { teams: groupTeams };

      for (const team of groupTeams) {
        team.group = groupName;
        await team.save();
      }

      // Matchlarni yaratamiz
      groups[groupName].matches = [];

      for (let a = 0; a < groupTeams.length; a++) {
        for (let b = a + 1; b < groupTeams.length; b++) {
          const match = await Match.create({
            tournament: tournament._id,
            teamA: groupTeams[a]._id,
            teamB: groupTeams[b]._id,
            groupStage: true,
            stage: "group",
          });

          groups[groupName].matches.push(match);
        }
      }
    }

    tournament.status = "active";
    tournament.startDate = new Date();
    await tournament.save();

    // qaytarishda team ismlari bilan matchlarni populate qilamiz
    for (const groupName of Object.keys(groups)) {
      groups[groupName].matches = await Match.find({
        _id: { $in: groups[groupName].matches.map((m) => m._id) },
      })
        .populate("teamA", "name")
        .populate("teamB", "name");
    }

    res.status(200).json({
      success: true,
      message: "Turnir boshlandi!",
      groups,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


module.exports = { createTournament, getMyTournaments, startTournament,getTournamentDetails }
