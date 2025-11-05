const User = require("../models/User");
const AdminInvite = require("../models/AdminInvite");

const registerUser = async (req, res) => {
  try {
    const { telegramId, username, inviteToken } = req.body;

    let role = "player";

    // SUPERADMIN tekshiruvi
    if (String(process.env.SUPERADMIN_ID) === String(telegramId)) {
      role = "superadmin";
    }
    // ADMIN taklif havolasi orqali ro'yxatga olish
    else if (inviteToken) {
      const invite = await AdminInvite.findOne({
        token: inviteToken,
        used: false,
        expiresAt: { $gt: new Date() },
      });

      if (!invite) {
        return res.status(400).json({
          success: false,
          message: "❌ Bu taklif havolasi ishlatilgan yoki muddati tugagan.",
        });
      }

      role = "admin";
      // ✅ Yangi admin qo'shilganda superadmin telegramiga habar yuborish
      if (global.bot) { 
        global.bot.telegram.sendMessage(
          process.env.SUPERADMIN_ID,
          `✅ Yangi admin qo'shildi!\n👤 Username: @${username}\n🔑 Rol: admin`
        );
      }
      invite.used = true;
      await invite.save();
    } 

    // Foydalanuvchi mavjud bo'lsa => rol o'zgarmaydi
    let user = await User.findOne({ telegramId });
    if (!user) {
      user = await User.create({ telegramId, username, role });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("❌ Register error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { registerUser };
