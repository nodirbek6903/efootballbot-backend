const router = require("express").Router()
const {createTournament,getMyTournaments,startTournament,getTournamentDetails} = require("../controllers/tournamentController")
const {notifyPlayers} = require("../controllers/adminController")
const {authenticate} = require("../middlewares/authMiddleware")
const {authorizeRoles} = require("../middlewares/roleMiddleware")

router.post("/create",authenticate,authorizeRoles("admin"),createTournament)
router.get("/details/:tournamentId", authenticate, authorizeRoles("admin","superadmin"), getTournamentDetails)
router.get("/my", authenticate,authorizeRoles("admin"),getMyTournaments)
router.post("/:id/start", authenticate,authorizeRoles("admin"),startTournament)
router.post("/:id/notify",authenticate, authorizeRoles("admin"),notifyPlayers)

module.exports = router