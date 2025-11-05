const router = require("express").Router()
const {createAdminInvite,getAllAdmins,toggleAdminStatus,getUserByTelegramId} = require("../controllers/adminController")
const {authenticate} = require("../middlewares/authMiddleware")
const {authorizeRoles} = require("../middlewares/roleMiddleware")


router.post("/create-invite",authenticate, authorizeRoles("superadmin"),createAdminInvite)
router.get("/list",authenticate,authorizeRoles("superadmin"),getAllAdmins)
router.get("/:telegramId", getUserByTelegramId)
router.patch("/:adminId/toggle",authenticate,authorizeRoles("superadmin"),toggleAdminStatus)

module.exports = router