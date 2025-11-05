const router = require("express").Router()
const {addPlayerToTeam,getTeamsByTournament} = require("../controllers/teamController")
const {authenticate} = require("../middlewares/authMiddleware")
const {authorizeRoles} = require("../middlewares/roleMiddleware")


router.post("/add-player",authenticate,authorizeRoles("player","admin"), addPlayerToTeam)
router.get("/:tournamentId",authenticate, getTeamsByTournament)

module.exports = router