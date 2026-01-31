const express = require("express");
const http = require("http");
const cors = require("cors");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const multer = require("multer");
const path = require("path");

const redis = require("./config/redis");
const connectDB = require("./config/db");
const User = require("./models/User");
const Message = require("./models/Message");

dotenv.config();

/* ---------- APP & SERVER ---------- */
const app = express();
const server = http.createServer(app);

/* ---------- SOCKET.IO ---------- */
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

const PORT = process.env.PORT || 4000;

/* ---------- MIDDLEWARE ---------- */
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());
app.use("/uploads", express.static("uploads"));

/* ---------- DB ---------- */
connectDB();

/* ---------- FILE UPLOAD ---------- */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

/* ---------- HEALTH CHECK ---------- */
app.get("/", (req, res) => {
  res.send("Server running");
});

/* =====================================================
   =============== YOUR ORIGINAL OTP APIs ===============
   ===================================================== */

/* ---------- SEND OTP ---------- */
app.post("/welcome/otp", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await redis.set(`otp:${email}`, otp, { EX: 300 });

    return res.json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (err) {
    console.error("OTP API ERROR:", err);
    return res.status(500).json({ error: "Failed to send OTP" });
  }
});

/* ---------- VERIFY OTP ---------- */
app.post("/welcome/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: "Email and OTP are required" });
    }

    const savedOtp = await redis.get(`otp:${email}`);

    if (!savedOtp) {
      return res.status(400).json({ error: "OTP expired or not found" });
    }

    if (savedOtp.toString() !== otp) {
      return res.status(400).json({ error: "Invalid OTP" });
    }

    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        email,
        isVerified: true,
      });
    } else {
      user.isVerified = true;
      await user.save();
    }

    await redis.del(`otp:${email}`);

    const token = jwt.sign(
      { userId: user._id, email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    return res.json({
      message: "OTP verified successfully",
      token,
      userId: user._id, // 🔑 IMPORTANT for frontend chat
    });
  } catch (err) {
    console.error("VERIFY OTP ERROR:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

/* =====================================================
   ================= CHAT / USERS APIs =================
   ===================================================== */

/* ---------- LOGIN (OPTIONAL, NON-OTP) ---------- */
app.post("/auth/login", async (req, res) => {
  const { email, name } = req.body;

  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ email, name, isVerified: true });
  }

  res.json({
    userId: user._id,
    name: user.name,
  });
});

/* ---------- GET USERS (LEFT PANEL) ---------- */
app.get("/users", async (req, res) => {
  const search = req.query.search || "";

  const users = await User.find({
    email: { $regex: search, $options: "i" },
  }).select("_id email name");

  res.json(users);
});

/* ---------- GET MESSAGES BY ROOM ---------- */
app.get("/messages/:roomId", async (req, res) => {
  const messages = await Message.find({
    roomId: req.params.roomId,
  }).sort({ createdAt: 1 });

  res.json(messages);
});

/* ---------- FILE UPLOAD ---------- */
app.post("/upload", upload.single("file"), (req, res) => {
  res.json({
    fileUrl: `http://localhost:${PORT}/uploads/${req.file.filename}`,
  });
});

/* =====================================================
   ================= SOCKET.IO LOGIC ===================
   ===================================================== */

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("join_room", (roomId) => {
    socket.join(roomId);
  });

  socket.on("send_message", async (data) => {
    try {
      const savedMessage = await Message.create(data);
      io.to(data.roomId).emit("receive_message", savedMessage);
    } catch (err) {
      console.error("Message save error:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

/* ---------- START SERVER ---------- */
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
