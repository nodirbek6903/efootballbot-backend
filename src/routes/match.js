const router = require("express").Router()
const {getPlayerMatches,approveResult,getPendingResults,submitResult,getGroupStandings} = require("../controllers/matchController")
const {authenticate} = require("../middlewares/authMiddleware")
const {authorizeRoles} = require("../middlewares/roleMiddleware")

router.get("/my-matches", authenticate, authorizeRoles("player","admin"), getPlayerMatches)

router.post("/:matchId/result", authenticate, submitResult)
router.get("/pending",authenticate, authorizeRoles("admin"), getPendingResults)
router.post("/:matchId/approve",authenticate, authorizeRoles("admin"),approveResult)
router.get("/standings/:tournamentId", getGroupStandings)

module.exports = router