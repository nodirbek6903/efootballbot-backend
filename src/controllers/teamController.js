const Team = require("../models/Team");
const User = require("../models/User");
const Tournament = require("../models/Tournament")

const addPlayerToTeam = async (req, res) => {
  const { teamId, playerId } = req.body;

  const team = await Team.findById(teamId).populate("tournament")
  const player = await User.findById(playerId);

  if (!team || !player) {
    return res.status(404).json({ message: "Team or Player not found" });
  }


  const playersCount = team.players.length;
  const maxPlayersPerTeam = team.tournament.playersPerTeam
  if (playersCount >= maxPlayersPerTeam) {
    return res.status(400).json({ message: "Team is full" });
  }

  if (team.players.includes(player._id)) {
    return res.status(400).json({ message: "Player already in team" });
  }

  team.players.push(player._id);
  await team.save();

  // turnir to'liq to'ldimi -tekshiramiz
  const tournament = team.tournament
  const admin = await User.findById(tournament.createdBy)

  const allTeams = await Team.find({tournament: tournament._id})
  const currentPlayers = allTeams.reduce((sum,t) => sum + t.players.length, 0)
  const requiredPlayers = tournament.teamCount * tournament.playersPerTeam

  // agar jamoalar barchasi tolgan bolsa turnir yaratgan adminga habar yuborish
  if(currentPlayers === requiredPlayers && global.bot && admin.telegramId){
    global.bot.telegram.sendMessage(
      admin.telegramId,
      ` *${tournament.name}* turniri uchun barcha jamoalar to'liq shakllandi!`,
      {
        parse_mode:"Markdown",
        reply_markup: {
          inline_keyboard:[
            [{text: "👥 Jamoalarni ko'rish", callback_data: `teams_${tournament._id}`}]
          ]
        }
      }
    )
  }

  res.json({ success: true, team });
};

const getTeamsByTournament = async (req, res) => {
  try {
    const { tournamentId } = req.params;

    const tournament = await Tournament.findById(tournamentId);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: "Turnir topilmadi"
      });
    }

    const teams = await Team.find({ tournament: tournamentId })
      .populate("players", "telegramId username");

    res.json({
      success: true,
      tournament: {
        _id: tournament._id,
        name: tournament.name,
        status: tournament.status,
        playersPerTeam: tournament.playersPerTeam,
        teamCount: tournament.teamCount
      },
      teams
    });
  } catch (error) {
    console.error("getTeamsByTournament xato:", error);
    res.status(500).json({ success: false, message: "Server xatosi" });
  }
};


module.exports = { getTeamsByTournament, addPlayerToTeam };
