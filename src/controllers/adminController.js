const AdminInvite = require("../models/AdminInvite");
const User = require("../models/User");
const Player = require("../models/Player");
const crypto = require("crypto");
const axios = require("axios")

const BOT_TOKEN = process.env.BOT_TOKEN;
const BOT_API_URL = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

async function sendTelegramMessage(chatId, text) {
  try {
    await axios.post(BOT_API_URL, {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
    });
  } catch (err) {
    console.error(`❌ ${chatId} ga yuborilmadi:`, err.response?.data || err.message);
  }
}

// 🔑 Superadmin tomonidan admin uchun taklif havolasi yaratish
const createAdminInvite = async (req, res) => {
  try {
    const superadminId = req.user._id;

    // Avval muddati o‘tmagan va ishlatilmagan taklif mavjudmi — tekshiramiz
    let existingInvite = await AdminInvite.findOne({
      createdBy: superadminId,
      used: false,
      expiresAt: { $gt: new Date() },
    });

    if (existingInvite) {
      return res.status(200).json({
        success: true,
        inviteLink: `https://t.me/${process.env.BOT_USERNAME}?start=${existingInvite.token}`,
        message: "⚠️ Sizda hali ishlatilmagan yoki muddati tugamagan taklif mavjud!",
      });
    }

    // Yangi token yaratamiz
    const token = crypto.randomBytes(16).toString("hex");

    await AdminInvite.create({
      createdBy: superadminId,
      token,
    });

    return res.status(201).json({
      success: true,
      inviteLink: `https://t.me/${process.env.BOT_USERNAME}?start=${token}`,
      message: "✅ Yangi taklif havolasi yaratildi!",
    });
  } catch (error) {
    console.error("Invite yaratishda xatolik:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 🔍 Barcha adminlarni olish
const getAllAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: "admin" });
    res.json(admins);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🔄 Admin faoliyat holatini o‘zgartirish (yoqish/o‘chirish)
const toggleAdminStatus = async (req, res) => {
  try {
    const { adminId } = req.params;
    const admin = await User.findById(adminId);

    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin topilmadi" });
    }

    admin.isActive = !admin.isActive;
    await admin.save();

    res.json({ success: true, admin });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🧾 Telegram ID orqali foydalanuvchini topish
const getUserByTelegramId = async (req, res) => {
  try {
    const { telegramId } = req.params;
    const user = await User.findOne({ telegramId });

    if (!user) {
      return res.status(404).json({ success: false, message: "Foydalanuvchi topilmadi" });
    }

    res.json({ isActive: user.isActive });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 📢 Turnirdagi barcha o'yinchilarga real xabar yuborish (bot orqali)
const notifyPlayers = async (req, res) => {
  try {
    const { id } = req.params; // tournamentId
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: "Xabar matni kiritilmadi." });
    }

    // Turnirdagi barcha o'yinchilarni topamiz
    const players = await Player.find({ tournament: id }).populate("user", "telegramId username");

    if (!players || players.length === 0) {
      return res.status(404).json({ success: false, message: "Turnirda o'yinchilar topilmadi." });
    }

    // Unikal Telegram ID'larni yig‘amiz
    const uniqueTelegramIds = [...new Set(players.map(p => p.user?.telegramId).filter(Boolean))];

    // Har bir o'yinchiga xabar yuboramiz
    for (const chatId of uniqueTelegramIds) {
      await sendTelegramMessage(chatId, `<b>Turnir xabari:</b>\n\n${message}`);
    }

    return res.json({
      success: true,
      count: uniqueTelegramIds.length,
      message: "✅ Xabar barcha o'yinchilarga yuborildi!",
    });
  } catch (err) {
    console.error("notifyPlayers error:", err);
    res.status(500).json({ success: false, message: "Server xatosi." });
  }
};

module.exports = {
  createAdminInvite,
  getAllAdmins,
  toggleAdminStatus,
  getUserByTelegramId,
  notifyPlayers,
};
