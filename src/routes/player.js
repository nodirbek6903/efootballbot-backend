const router = require("express").Router()
const {joinTournament,getMyTournaments,getMyStats,getPlayerStatsById} = require("../controllers/playerController")
// const {authenticate} = require("../middlewares/authMiddleware")
const { authorizeRoles } = require("../middlewares/roleMiddleware")


router.post("/join",joinTournament)
router.get("/:telegramId/tournaments", getMyTournaments)
router.get("/stats/my/:telegramId/:tournamentId",getMyStats)
router.get("/stats/player/:playerId",authorizeRoles("admin"), getPlayerStatsById)

module.exports = router