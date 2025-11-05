const Match = require("../models/Match")
const Team = require("../models/Team")
const User = require("../models/User")
const MatchResult = require("../models/MatchResult")
const GroupStanding = require("../models/GroupStanding")
const PlayerStats = require("../models/PlayerStats")
const Player = require("../models/Player")



const getPlayerMatches = async (req, res) => {
  try {
    const telegramId = req.user.telegramId;
    const { tournamentId } = req.query;

    // Foydalanuvchini topamiz
    const user = await User.findOne({ telegramId });
    if (!user) {
      return res.json({
        success: true,
        matches: [],
        message: "Foydalanuvchi topilmadi",
      });
    }

    // Shu foydalanuvchining AYNAN shu turnirdagi jamoasini topamiz
    const team = await Team.findOne({
      tournament: tournamentId,   // 🔥 Bu MUHIM
      players: user._id,
    });

    if (!team) {
      return res.json({
        success: true,
        matches: [],
        message: "Siz ushbu turnirda jamoaga qo'shilmagansiz",
      });
    }

    // Shu jamoa o‘ynagan o‘yinlarni topamiz
    const matches = await Match.find({
      tournament: tournamentId,
      $or: [{ teamA: team._id }, { teamB: team._id }],
    })
      .populate({
        path: "teamA",
        select: "name players",
        populate: { path: "players", select: "username" },
      })
      .populate({
        path: "teamB",
        select: "name players",
        populate: { path: "players", select: "username" },
      })
      .populate("tournament", "name")
      .sort({ playedAt: 1 });

    return res.json({ success: true, matches, team });
  } catch (error) {
    console.error("getPlayerMatches xatosi:", error);
    return res.status(500).json({ message: "Serverda xato" });
  }
};

const submitResult = async (req,res) => {
  try {
    const {matchId} = req.params
    const {scoreA,scoreB} = req.body
    const userId = req.user._id

    const match =await Match.findById(matchId).populate("teamA teamB")
    if(!match){
      return res.status(404).json({success:false,message:"O'yin topilmadi."})
    }

    const userTeam = await Team.findOne({
      $or:[{_id:match.teamA}, {_id:match.teamB}],
      players:userId
    })

    if(!userTeam){
      return res.status(403).json({success:false, message:"Siz o'yinda qatnashmaysiz"})
    }

    const newResult = await MatchResult.create({
      match:match._id,
      submittedBy:userId,
      teamA:match.teamA,
      teamB:match.teamB,
      scoreA,
      scoreB,
      status:"pending"
    })

    const results = await MatchResult.find({match:match._id})
    if(results.length >= 2){
      const [r1, r2] = results
      if(r1.scoreA === r2.scoreA && r1.scoreB === r2.scoreB){
        await approveResultInternal(match._id, r1.scoreA, r1.scoreB)
        results.forEach(async (r) => {
          r.status = "approved"
          r.confirmed = true
          await r.save()
        })
        return res.json({success:true,message:"Natijalar mos.Avtomatik saqlandi."})
      }else{
        // farq bolsa 
        await Promise.all(
          results.map(async (r) => {
            r.status = "conflict"
            await r.save()
          })
        )
        return res.json({success:true,message:"Natijalar mos emas.Admin tasdiqlaydi."})
      }
    }
    res.json({
      success:true,
      message:"Natijangiz yuborildi va tasdiqlash kutilmoqda."
    })
  } catch (error) {
    console.error("Submit result error:",error)
    res.status(500).json({success:false,message:"Server xatosi"})
  }
}

const getPendingResults = async (req,res) => {
  try {
    const results = await MatchResult.find({
      status:{$in: ["pending","conflict"]}
    }).populate("match")
    .populate("submittedBy", "username telegramId")
    .populate("teamA teamB","name")

    res.json({success:true,results})
  } catch (error) {
    console.error("getPendingResults error:", error);
    res.status(500).json({ success: false, message: "Server xatosi." });
  }
}

const approveResult = async (req,res) => {
  try {
    const {matchId} = req.params
    const {scoreA,scoreB} = req.body

    const match = await Match.findById(matchId)
    if(!match){
      return res.status(404).json({success:false,message:"O'yin topilmadi"})
    }

    await approveResultInternal(matchId,scoreA,scoreB)

    await MatchResult.updateMany(
      {match:matchId},
      {status:"approved",confirmed:true}
    )

    res.json({success:true,message:"Natija tasdiqlandi va jadval yangilandi."})
  } catch (error) {
    console.error("approveResult error:", error);
    res.status(500).json({ success: false, message: "Server xatosi." });
  }
}

// ichki funksiya bu
const approveResultInternal = async (matchId,scoreA,scoreB) => {
  const match = await Match.findById(matchId)
  if(!match){
    return
  }

  match.scoreA = scoreA
  match.scoreB = scoreB
  match.playedAt = new Date()

  let winner = null
  if(scoreA > scoreB){
    winner = match.teamA
  }else if(scoreB > scoreA){
    winner = match.teamB
  }
  match.winner = winner
  await match.save()

  // groupstanding  yangilash
  const updateStanding = async (teamId,group,gf,ga,result) => {
    let standing = await GroupStanding.findOne({team:teamId})

    if(!standing){
      standing = new GroupStanding({
        tournament:match.tournament,
        team:teamId,
        group
      })
    }

    standing.played += 1
    standing.goalsFor +=gf
    standing.goalsAgainst += ga

    if(result === "win"){
      standing.wins += 1
      standing.points +=3
    }else if(result === "draw"){
      standing.draws +=1
      standing.points +=1
    }else if(result ==="loss"){
      standing.losses += 1
    }

    await standing.save()
  }

  const teamAData = await Team.findById(match.teamA)
  const teamBData = await Team.findById(match.teamB)

  const resultA = scoreA > scoreB ? "win" : scoreA === scoreB ? "draw" : "loss"
  const resultB = scoreB > scoreA ? "win" : scoreB === scoreA ? "draw" :"loss"

  await Promise.all([
     updateStanding(teamAData._id,teamAData.group,scoreA,scoreB, resultA),
    updateStanding(teamBData._id,teamBData.group,scoreB,scoreA,resultB)
  ])


  // **PlayerStats yangilash**
  const updatePlayerStats = async (team, result, goalsFor, goalsAgainst, tournamentId) => {
  for (const userId of team.players) {
    const player = await Player.findOne({ user: userId, tournament: tournamentId });
    if (!player) continue;

    let playerStats = await PlayerStats.findOne({ player: player._id, tournament: tournamentId });
    if (!playerStats) {
      playerStats = new PlayerStats({
        player: player._id,
        tournament: tournamentId,
        goals: 0,
        assists: 0,
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
      });
    }

    playerStats.matchesPlayed += 1;
    playerStats.goals += goalsFor;
    if (result === "win") playerStats.wins += 1;
    else if (result === "loss") playerStats.losses += 1;

    await playerStats.save();
  }
};



  await Promise.all([
  updatePlayerStats(teamAData, resultA, scoreA, scoreB, match.tournament),
  updatePlayerStats(teamBData, resultB, scoreB, scoreA, match.tournament),
]);
}

const getGroupStandings = async(req,res) => {
  try {
    const {tournamentId} = req.params

    const standings = await GroupStanding.find({tournament:tournamentId}).populate("team","name").sort({points:-1})

    const grouped = {}
    for(const s of standings){
      const group = s.group || "A"
      if(!grouped[group]){
        grouped[group] = []
      }
      const goalDifference = s.goalsFor - s.goalsAgainst

      grouped[group].push({
        teamName: s.team?.name || "Nomalum jamoa",
        played:s.played,
        wins:s.wins,
        draws:s.draws,
        losses:s.losses,
        goalsFor:s.goalsFor,
        goalsAgainst:s.goalsAgainst,
        goalDifference,
        points:s.points
      })
    }

    for(const g in grouped){
      grouped[g].sort((a,b) => {
        if(b.points !== a.points){
          return b.points - a.points
        }
        const diffA = a.goalDifference
        const diffB = b.goalDifference
        if(diffB !== diffA){
          return diffB - diffA
        }
        return b.goalsFor - a.goalsFor
      })
    }

    res.json({success:true,standings:grouped})
  } catch (error) {
    console.error("getGroupStandings xatosi:", error);
    res.status(500).json({ success: false, message: "Server xatosi" });
  }
}


module.exports = {getPlayerMatches,submitResult,getPendingResults,approveResult,getGroupStandings}