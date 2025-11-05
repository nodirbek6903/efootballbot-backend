require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.use(express.json());
// MongoDB connect
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.log("DB error:", err));

// Routes
app.use("/auth", require("./routes/auth"));
app.use("/admin", require("./routes/admin"));
app.use("/tournament", require("./routes/tournament"));
app.use("/team", require("./routes/team"));
app.use("/match", require("./routes/match"));
app.use("/player", require("./routes/player"));

app.get("/", (req, res) => res.send("🚀 Server is running and bot is active"));

// HTTP server + Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

global.io = io;
io.on("connection", (socket) => {
  console.log("Superadmin panel ulandi:", socket.id);
});

// === Server start ===
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
