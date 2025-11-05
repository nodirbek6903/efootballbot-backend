const User = require("../models/User")

const authenticate = async (req,res,next) => {
    try {
        const telegramId = req.headers["x-telegram-id"]

        if(!telegramId){
            return res.status(401).json({ message: "Telegram ID header missing" });
        }

        const user = await User.findOne({telegramId})

        if(!user){
            return res.status(404).json({ message: "User not found, please register" });
        }

        if(!user.isActive){
            return res.status(403).json({ message: "User is deactivated" });
        }

        req.user = user
        next()
    } catch (error) {
        return res.status(500).json({ message: err.message });
    }
}

module.exports = {authenticate}