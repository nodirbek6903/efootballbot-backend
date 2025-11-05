const PlayerStats = require("../models/PlayerStats");
const Player = require("../models/Player");
const Tournament = require("../models/Tournament");
const User = require("../models/User");
const Team = require("../models/Team");

// foydalanuvchi turnir jamoasiga qo'shish
const joinTournament = async (req, res) => {
  try {
    const { tournamentId, teamId, username, telegramId } = req.body;

    // user mavjudligini tekshiramiz
    let user = await User.findOne({ telegramId });

    if (!user) {
      user = await User.create({
        telegramId,
        username,
        role: "player",
      });
    }else if(!user.username || user.username === "unknown"){
      user.username = username
      await user.save()
    }

    // turnirni topamiz
    const tournament = await Tournament.findById(tournamentId);
    if (!tournament) {
      return res
        .status(404)
        .json({ success: false, message: "Turnir topilmadi" });
    }

    const team = await Team.findById(teamId).populate("players");
    if (!team) {
      return res.status(404).json({ success: false, message: "Jamoa topilmadi" });
    }

    if (team.players.length > tournament.playersPerTeam) {
      return res
        .status(400)
        .json({ success: false, message: "Bu jamoa allaqachon to'lgan!" });
    }

    //  shu user allaqachon shu turnirda o'ynayabdimi?
    const existingPlayer = await Player.findOne({
      user: user._id, 
      tournament: tournamentId,
    });

    if (existingPlayer) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Siz bu turnirda allaqachon ishtirokchisiz.",
        });
    }

    // yangi player yaratamiz
    const newPlayer = await Player.create({
      user: user._id,
      tournament: tournamentId,
      team: teamId,
    });

    // team ga push qilamiz
    team.players.push(user._id);
    await team.save();

    // playerstats yaratamiz
    await PlayerStats.create({
      player: newPlayer._id,
      tournament: tournamentId,
    });

    return res
      .status(201)
      .json({
        success: true,
        message: "Turnirga muvaffaqqiyatli qo'shildingiz!",
        player: newPlayer,
      });
  } catch (error) {
    console.error("❌ joinTournament xatolik:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// foydalanuvchi o'yin uchun statistikasi (bitta player bo'yicha)
const getMyStats = async (req,res) => {
  try {
    const { telegramId, tournamentId } = req.params; // clientdan turnirId olamiz

    const user = await User.findOne({ telegramId });
    if(!user){
      return res.json({success:false, message:"Siz hali ro'yxatdan o'tmagansiz"});
    }

    const player = await Player.findOne({ user: user._id, tournament: tournamentId })
      .populate("user tournament team");
    
    if(!player){
      return res.json({success:false,
        message:"Siz ushbu turnirda hech qanday o'yin o'ynamagansiz."
      });
    }

    const stats = await PlayerStats.findOne({ player: player._id, tournament: tournamentId });

    return res.json({
      success:true,
      player,
      stats: stats || {
        goals:0,
        assists:0,
        matchesPlayed:0,
        wins:0,
        losses:0
      }
    });
  } catch (error) {
    console.error("❌ getMyStats error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
}


// admin uchun player statistikasini korish
const getPlayerStatsById = async(req,res) => {
  try {
    const {playerId} = req.params

    const player = await Player.findById(playerId).populate("user tournament team")
    if(!player){
      return res.json({success:false, message:"O'yinchi topilmadi"})
    }

    const stats = await PlayerStats.findOne({player:playerId})

    return res.json({
      success:true,
      player,
      stats: stats || {
        goals:0,
        assists:0,
        matchesPlayed:0,
        wins:0,
        losses:0
      }
    })
  } catch (error) {
    console.error("❌ getPlayerStatsById error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
}


// O'yinchining o'z turnirlari ro'yxatini olish
const getMyTournaments = async (req, res) => {
  try {
    const { telegramId } = req.params;

    // Foydalanuvchini topamiz
    const user = await User.findOne({ telegramId });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Foydalanuvchi topilmadi" });
    }

    // Shu foydalanuvchiga tegishli playerlar
    const players = await Player.find({ user: user._id })
      .populate({
        path: "tournament",
        select: "name status startDate endDate teamCount playersPerTeam",
      })
      .populate({
        path: "team",
        select: "name players",
        populate: {
          path:"players",
          select:"username telegramId"
        }
      })
      .lean();

    if (!players || players.length === 0) {
      return res.json({
        success: true,
        tournaments: [],
        message: "Siz hali hech bir turnirda qatnashmagansiz.",
      });
    }

    // Har bir turnirni tayyor formatda qaytaramiz
    const tournaments = players.map((p) => ({
      tournamentId: p.tournament._id,
      name: p.tournament.name,
      status: p.tournament.status,
      playersPerTeam: p.tournament.playersPerTeam,
      teamCount: p.tournament.teamCount,
      team: p.team ? {
        name: p.team.name,
        players:p.team.players
      } : null,
    }));

    res.json({ success: true, tournaments });
  } catch (error) {
    console.error("❌ getMyTournaments xatolik:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


module.exports = {joinTournament,getMyTournaments,getMyStats,getPlayerStatsById };
