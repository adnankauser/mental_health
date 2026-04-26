import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import nodemailer from "nodemailer";
import { connectDB } from "./db.js";
import {
  User,
  Otp,
  Counselor,
  MoodEntry,
  Assessment,
  Appointment,
  CommunityPost,
  Comment,
  PostLike,
  ReportedPost,
  Resource,
  Helpline,
  ActivityEntry,
  Feedback,
} from "./models.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "campus-mind-secret-change-in-prod";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";

// ----- Email transporter (optional) -----
const emailTransporter = process.env.SMTP_USER
  ? nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

async function sendEmailAlert({ to, userName, moodStatus, locationUrl, time }) {
  if (!emailTransporter || !to) return false;
  try {
    await emailTransporter.sendMail({
      from: `"MindCare AI" <${process.env.SMTP_USER}>`,
      to,
      subject: `⚠️ Emergency Alert: ${userName} may need help`,
      html: `
        <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;background:#0f172a;color:#e5e7eb;border-radius:12px;">
          <h2 style="color:#f87171;margin:0 0 16px">⚠️ Emergency Alert</h2>
          <p><strong>${userName}</strong> has triggered an emergency alert on MindCare AI.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;">
            <tr><td style="padding:8px;color:#94a3b8">Mood Status</td><td style="padding:8px">${moodStatus}</td></tr>
            <tr><td style="padding:8px;color:#94a3b8">Time</td><td style="padding:8px">${time}</td></tr>
            ${locationUrl ? `<tr><td style="padding:8px;color:#94a3b8">Location</td><td style="padding:8px"><a href="${locationUrl}" style="color:#60a5fa">View on Google Maps</a></td></tr>` : ""}
          </table>
          <p style="color:#94a3b8;font-size:14px">Please reach out to them as soon as possible. If you believe they are in immediate danger, call emergency services (112).</p>
          <p style="color:#475569;font-size:12px;margin-top:24px">This alert was sent by MindCare AI — Digital Mental Health Support System</p>
        </div>
      `,
    });
    return true;
  } catch (e) {
    console.error("Email alert failed:", e.message);
    return false;
  }
}

app.use(cors());
app.use(express.json());

// ----- Rate limiting -----
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: "Too many requests, please try again later." } });
const apiLimiter = rateLimit({ windowMs: 1 * 60 * 1000, max: 60, message: { error: "Too many requests, please try again later." } });
app.use("/api/auth", authLimiter);
app.use("/api/ai", apiLimiter);

function requireDb(req, res, next) {
  // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error:
        "Database not connected. If you are using MongoDB Atlas, add your IP in Atlas Network Access (or allow 0.0.0.0/0 for testing) and restart the backend.",
    });
  }
  return next();
}

// ----- Auth middleware -----
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role || "student";
  } catch (e) {}
  next();
}
function requireAuth(req, res, next) {
  if (!req.userId) return res.status(401).json({ error: "Login required" });
  next();
}
function requireAdmin(req, res, next) {
  if (req.userRole !== "admin") return res.status(403).json({ error: "Admin only" });
  next();
}

// ----- AI helpers (ChatGPT integration) -----
function detectCrisis(text = "") {
  const lowered = String(text || "").toLowerCase();
  const triggerWords = [
    "i want to die",
    "want to die",
    "kill myself",
    "take my life",
    "end my life",
    "suicide",
    "self-harm",
    "self harm",
    "hurt myself",
    "cut myself",
  ];
  return triggerWords.some((w) => lowered.includes(w));
}

function fallbackGeneralReply(userText = "") {
  const lower = String(userText || "").toLowerCase();
  if (lower.includes("exam") || lower.includes("test")) {
    return "Exam stress is common. Try a short revision plan for today: 25-minute study blocks with 5-minute breaks, and one small goal for each block. You’ve got this.";
  }
  if (lower.includes("lonely") || lower.includes("alone")) {
    return "Loneliness is really painful. Consider reaching out to one trusted person today, even briefly, or join the community here. You’re not alone.";
  }
  if (lower.includes("relationship")) {
    return "Relationship issues can feel heavy. It’s okay to take space and talk to someone you trust or a counselor when you’re ready.";
  }
  if (lower.includes("academic") || lower.includes("pressure") || lower.includes("overwhelm")) {
    return "When things feel too much, break tasks into one small step. Do one thing, then take a short break. Progress over perfection.";
  }
  if (lower.includes("sleep")) {
    return "Sleep affects everything. Try a consistent bedtime, no screens 30 minutes before bed, and the 4-4-6 breathing exercise.";
  }
  return "Thanks for sharing. Try breaking things into smaller steps, take short breaks, and be kind to yourself. If it feels unbearable or unsafe, please contact a helpline or emergency services.";
}

function fallbackCrisisReply({ helplines = [] } = {}) {
  const helplineLines =
    Array.isArray(helplines) && helplines.length
      ? helplines
          .map((h) => `${h.label}: ${h.phone}`)
          .slice(0, 5)
          .join(" | ")
      : "";
  return (
    "I’m really glad you reached out. If you’re in immediate danger, call your local emergency number right now.\n\n" +
    "If you can, please reach out to a trusted person near you or contact a crisis helpline.\n" +
    (helplineLines ? `Helplines: ${helplineLines}.` : "If you don’t know what number to call, search your local crisis helpline.")
  );
}

async function getHelplinesSafe() {
  try {
    if (mongoose.connection.readyState !== 1) return [];
    const helplines = await Helpline.find();
    return helplines || [];
  } catch (e) {
    return [];
  }
}

async function callOpenAIChat({ messages }) {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY not set");
  }

  const resp = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages,
      temperature: 0.35,
      max_tokens: 350,
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || "OpenAI request failed";
    throw new Error(msg);
  }
  return data?.choices?.[0]?.message?.content || "";
}

// ----- Auth routes -----
app.post("/api/auth/register", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
    const { name, email, password, college, yearOfStudy } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password required" });
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(400).json({ error: "Email already registered" });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hash,
      college: college || "",
      yearOfStudy: yearOfStudy || "",
    });
    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET);
    res
      .status(201)
      .json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          college: user.college,
          yearOfStudy: user.yearOfStudy,
          role: user.role,
        },
        token,
      });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.blocked) return res.status(401).json({ error: "Invalid email or password" });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });
    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET);
    res.json({ user: { id: user.id, name: user.name, email: user.email, college: user.college, yearOfStudy: user.yearOfStudy, role: user.role }, token });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  if (!req.userId) return res.json({ user: null });
  User.findById(req.userId)
    .then((user) => {
      if (!user || user.blocked) return res.json({ user: null });
      return res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          college: user.college,
          yearOfStudy: user.yearOfStudy,
          role: user.role,
          trustedContact: user.trustedContact,
        },
      });
    })
    .catch(() => res.json({ user: null }));
});

app.post("/api/auth/forgot-password", (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { email } = req.body;
  const emailNorm = (email || "").toLowerCase();
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  Otp.create({ email: emailNorm, otp, expiresAt }).catch(() => {});
  // In production send email; for demo just return success with OTP
  res.json({
    message: "If this email is registered, you will receive an OTP. Check your inbox.",
    demoOtp: otp,
  });
});

app.post("/api/auth/verify-otp", async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { email, otp } = req.body;
  const emailNorm = (email || "").toLowerCase();
  const stored = await Otp.findOne({ email: emailNorm }).sort({ createdAt: -1 });
  if (!stored || stored.otp !== otp || Date.now() > stored.expiresAt.getTime()) {
    return res.status(400).json({ error: "Invalid or expired OTP" });
  }
  // Don't delete OTP yet — keep it for the reset step
  return res.json({ message: "OTP verified. You can reset your password." });
});

app.post("/api/auth/reset-password", async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) return res.status(400).json({ error: "Email, OTP and new password required" });
  if (newPassword.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });
  const emailNorm = email.toLowerCase();
  const stored = await Otp.findOne({ email: emailNorm }).sort({ createdAt: -1 });
  if (!stored || stored.otp !== otp || Date.now() > stored.expiresAt.getTime()) {
    return res.status(400).json({ error: "Invalid or expired OTP. Please request a new one." });
  }
  const user = await User.findOne({ email: emailNorm });
  if (!user) return res.status(404).json({ error: "User not found" });
  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  await Otp.deleteMany({ email: emailNorm });
  return res.json({ message: "Password reset successfully. You can now log in." });
});

app.patch("/api/auth/trusted-contact", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.trustedContact = req.body.trustedContact || "";
  await user.save();
  res.json({ trustedContact: user.trustedContact });
});

// ----- Profile update -----
app.patch("/api/auth/profile", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  const { name, college, yearOfStudy, trustedContact } = req.body;
  if (name) user.name = name.trim();
  if (college !== undefined) user.college = college;
  if (yearOfStudy !== undefined) user.yearOfStudy = yearOfStudy;
  if (trustedContact !== undefined) user.trustedContact = trustedContact;
  await user.save();
  res.json({ user: { id: user.id, name: user.name, email: user.email, college: user.college, yearOfStudy: user.yearOfStudy, role: user.role, trustedContact: user.trustedContact } });
});

// ----- Mood -----
app.post("/api/mood", authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const userId = req.userId;
  if (!userId) return res.status(401).json({ error: "Login required" });
  const { mood, stress, sleepHours, workload } = req.body;
  const entry = await MoodEntry.create({
    userId,
    mood: Number(mood) || 5,
    stress: Number(stress) || 5,
    sleepHours: Number(sleepHours ?? 7),
    workload: Number(workload) || 5,
  });
  res.status(201).json(entry);
});

app.get("/api/mood", authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const userId = req.userId || req.query.userId;
  if (!userId) return res.status(401).json({ error: "Login required" });
  const userEntries = await MoodEntry.find({ userId }).sort({ createdAt: 1 });
  const last7 = userEntries.slice(-7);
  let insight = "Keep tracking your mood to see patterns.";
  if (last7.length >= 3) {
    const avgSleep = last7.reduce((s, e) => s + (Number(e.sleepHours) || 0), 0) / last7.length;
    const avgStress = last7.reduce((s, e) => s + (Number(e.stress) || 0), 0) / last7.length;
    if (avgSleep < 6 && avgStress > 6) insight = "Your stress is higher when your sleep is below 6 hours. Try prioritizing rest this week.";
    else if (avgStress > 7) insight = "Your recent stress levels are high. Consider lighter workload and short relaxation breaks.";
  }
  res.json({ entries: userEntries, insight });
});

// ----- Assessment -----
app.post("/api/assessment", authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const userId = req.userId;
  if (!userId) return res.status(401).json({ error: "Login required" });
  const { type, answers = [] } = req.body;
  const score = answers.reduce((s, v) => s + Number(v || 0), 0);
  let risk = "low";
  if (score >= 15) risk = "high";
  else if (score >= 10) risk = "moderate";
  const nextSteps =
    risk === "high"
      ? "Please talk to a counselor. You can book an anonymous session from the Counseling section."
      : risk === "moderate"
      ? "Keep monitoring your mood and try breathing exercises and breaks."
      : "You seem to be doing okay. Keep healthy routines.";
  const record = await Assessment.create({ userId, type, score, risk, nextSteps, answers });
  res.json(record);
});

app.get("/api/assessment/history", authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const userId = req.userId || req.query.userId;
  if (!userId) return res.status(401).json({ error: "Login required" });
  const list = await Assessment.find({ userId }).sort({ createdAt: -1 });
  res.json(list);
});

// ----- Community -----
app.get("/api/community", authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const userId = req.userId || null;
  const posts = await CommunityPost.find().sort({ createdAt: -1 });
  const postIds = posts.map((p) => p.id);
  const [likes, comments] = await Promise.all([
    PostLike.find({ postId: { $in: postIds } }),
    Comment.find({ postId: { $in: postIds } }).sort({ createdAt: 1 }),
  ]);
  const likesByPost = {};
  const likedByUser = {};
  likes.forEach((l) => {
    const pid = l.postId.toString();
    likesByPost[pid] = (likesByPost[pid] || 0) + 1;
    if (userId && l.userId.toString() === userId.toString()) {
      likedByUser[pid] = true;
    }
  });
  const commentsByPost = {};
  comments.forEach((c) => {
    const pid = c.postId.toString();
    commentsByPost[pid] = commentsByPost[pid] || [];
    commentsByPost[pid].push(c);
  });
  res.json(
    posts.map((p) => ({
      ...p.toObject(),
      likes: likesByPost[p.id] || 0,
      liked: !!likedByUser[p.id],
      comments: commentsByPost[p.id] || [],
    }))
  );
});

app.post("/api/community", authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { topic, content } = req.body;
  const text = (content || "").toLowerCase();
  if (text.includes("kill myself") || text.includes("suicide") || text.includes("end my life")) return res.status(400).json({ blocked: true, message: "This looks like a crisis message. Please use Emergency Help or contact a helpline." });
  const post = await CommunityPost.create({
    userId: req.userId || undefined,
    topic: topic || "General",
    content: content || "",
  });
  res.status(201).json(post);
});

app.post("/api/community/:id/like", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { id } = req.params;
  const post = await CommunityPost.findById(id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  const existing = await PostLike.findOne({ postId: id, userId: req.userId });
  if (existing) {
    await existing.deleteOne();
  } else {
    await PostLike.create({ postId: id, userId: req.userId });
  }
  const likeCount = await PostLike.countDocuments({ postId: id });
  res.json({ likes: likeCount });
});

app.post("/api/community/:id/comment", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { id } = req.params;
  const { content } = req.body;
  const post = await CommunityPost.findById(id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  const comment = await Comment.create({
    postId: id,
    userId: req.userId,
    content: content || "",
  });
  res.status(201).json(comment);
});

app.post("/api/community/:id/report", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { id } = req.params;
  const { reason } = req.body;
  const post = await CommunityPost.findById(id);
  if (!post) return res.status(404).json({ error: "Post not found" });
  await ReportedPost.create({ postId: id, userId: req.userId, reason: reason || "" });
  res.json({ message: "Report submitted. Moderators will review." });
});

// ----- Counselors & Appointments -----
app.get("/api/counselors", async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await Counselor.find();
  res.json(list);
});

app.post("/api/appointments", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { counselorId, date, time, mode, anonymous } = req.body;
  const counselor = await Counselor.findById(counselorId);
  if (!counselor) return res.status(400).json({ error: "Invalid counselor" });
  const apt = await Appointment.create({
    userId: req.userId,
    counselorId,
    counselorName: counselor.name,
    date,
    time,
    mode: mode || "chat",
    anonymous: !!anonymous,
    status: "scheduled",
  });
  res.status(201).json(apt);
});

app.get("/api/appointments", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await Appointment.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json(list);
});

app.patch("/api/appointments/:id/cancel", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const apt = await Appointment.findOne({ _id: req.params.id, userId: req.userId });
  if (!apt) return res.status(404).json({ error: "Appointment not found" });
  apt.status = "cancelled";
  await apt.save();
  res.json(apt);
});

// ----- Resources -----
app.get("/api/resources", async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await Resource.find().sort({ createdAt: -1 });
  res.json(list);
});

// ----- AI Stress Prediction -----
app.get("/api/mood/prediction", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const entries = await MoodEntry.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(14);
  if (entries.length < 3) return res.json({ prediction: null, message: "Log at least 3 mood entries to get a prediction." });
  const avgStress = entries.reduce((s, e) => s + e.stress, 0) / entries.length;
  const avgSleep = entries.reduce((s, e) => s + e.sleepHours, 0) / entries.length;
  const avgMood = entries.reduce((s, e) => s + e.mood, 0) / entries.length;
  const trend = entries.length >= 5 ? entries.slice(0, 3).reduce((s, e) => s + e.stress, 0) / 3 - entries.slice(-3).reduce((s, e) => s + e.stress, 0) / 3 : 0;
  let level = "stable";
  let advice = "Your stress levels look manageable. Keep up your current routines.";
  if (avgStress >= 7.5 || (avgSleep < 5.5 && avgStress >= 6)) {
    level = "high";
    advice = "Your recent data suggests elevated stress. Consider reducing workload, improving sleep, and booking a counselor session.";
  } else if (avgStress >= 5.5 || avgMood <= 4) {
    level = "moderate";
    advice = "Moderate stress detected. Try daily 10-minute breaks, the 4-4-6 breathing exercise, and limit screen time before bed.";
  }
  if (trend > 1.5) advice += " Stress appears to be increasing — take action now.";
  res.json({ prediction: level, avgStress: +avgStress.toFixed(1), avgSleep: +avgSleep.toFixed(1), avgMood: +avgMood.toFixed(1), trend: +trend.toFixed(2), advice });
});

// ----- Emergency -----
app.post("/api/emergency/check", async (req, res) => {
  const { text = "" } = req.body;
  const lowered = text.toLowerCase();
  const triggerWords = ["i want to die", "suicide", "end my life"];
  const isEmergency = triggerWords.some((w) => lowered.includes(w));
  if (!isEmergency) return res.json({ emergency: false });
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const helplines = await Helpline.find();
  res.json({
    emergency: true,
    message: "You are not alone. Please contact a helpline or trusted person immediately.",
    helplines,
  });
});

app.get("/api/helplines", async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await Helpline.find();
  res.json(list);
});

app.post("/api/emergency/alert-contact", authMiddleware, requireAuth, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const user = await User.findById(req.userId);
  const contact = user?.trustedContact;
  if (!contact) return res.status(400).json({ error: "No trusted contact set. Add one in your profile." });

  const { location, moodStatus = "Unknown" } = req.body || {};
  const locationUrl = location?.lat && location?.lng
    ? `https://maps.google.com/?q=${location.lat},${location.lng}`
    : null;
  const time = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  // Log the alert
  await ActivityEntry.create({
    type: "emergency_alert",
    userId: req.userId,
    contact,
    ...(location ? { payload: { location, locationUrl } } : {}),
  });

  // Send email if contact looks like an email
  let emailSent = false;
  if (contact.includes("@")) {
    emailSent = await sendEmailAlert({
      to: contact,
      userName: user.name,
      moodStatus,
      locationUrl,
      time,
    });
  }

  res.json({
    message: `Alert sent to your trusted contact (${contact}).${emailSent ? " Email delivered." : ""} Please also call a helpline if you need immediate support.`,
    locationUrl,
    emailSent,
  });
});

// ----- AI routes -----
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message = "", history = [] } = req.body || {};
    const userMessage = String(message || "").trim();
    if (!userMessage) return res.status(400).json({ error: "message is required" });

    const emergency = detectCrisis(userMessage);
    if (emergency) {
      const helplines = await getHelplinesSafe();
      return res.json({ emergency: true, reply: fallbackCrisisReply({ helplines }), helplines, provider: "fallback" });
    }

    // If no key is configured, still return a useful (non-AI) reply.
    if (!OPENAI_API_KEY) {
      return res.json({ emergency: false, reply: fallbackGeneralReply(userMessage), helplines: [], provider: "fallback" });
    }

    const safeHistory = Array.isArray(history) ? history : [];
    const openAiHistory = safeHistory
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content.trim() }));

    const systemPrompt =
      "You are a supportive study & mental health companion for a college student. " +
      "You must not provide medical diagnosis. " +
      "Be empathetic, practical, and specific. " +
      "If the user expresses self-harm or suicide, immediately encourage contacting local emergency services or a crisis helpline, and suggest reaching out to a trusted person. " +
      "Keep responses concise (max ~5 short paragraphs).";

    const openAiMessages = [
      { role: "system", content: systemPrompt },
      ...openAiHistory,
      { role: "user", content: userMessage },
    ];

    const reply = await callOpenAIChat({ messages: openAiMessages });
    return res.json({ emergency: false, reply, helplines: [], provider: "openai" });
  } catch (e) {
    // Never break the UI; fall back to heuristics.
    return res.json({ emergency: false, reply: fallbackGeneralReply(req.body?.message || ""), helplines: [], provider: "fallback" });
  }
});

app.post("/api/ai/emergency-assist", async (req, res) => {
  try {
    const { message = "", history = [] } = req.body || {};
    const userMessage = String(message || "").trim();
    if (!userMessage) return res.status(400).json({ error: "message is required" });

    const emergency = detectCrisis(userMessage);
    if (emergency) {
      const helplines = await getHelplinesSafe();
      return res.json({ emergency: true, reply: fallbackCrisisReply({ helplines }), helplines, provider: "fallback" });
    }

    if (!OPENAI_API_KEY) {
      // Crisis triggers are handled above; for non-emergency inputs, use targeted breathing/grounding guidance.
      const lower = userMessage.toLowerCase();
      if (lower.includes("panic") || lower.includes("anxious") || lower.includes("anxiety") || lower.includes("breath")) {
        return res.json({
          emergency: false,
          reply: "Panic can feel scary but it will pass. Try this now: inhale slowly for 4 seconds, hold for 4, exhale for 6. Do 5 cycles. Also try grounding: name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste.",
          helplines: [],
          provider: "fallback",
        });
      }
      if (lower.includes("alone") || lower.includes("lonely")) {
        return res.json({
          emergency: false,
          reply: "Feeling alone can hurt a lot. You deserve support. If possible, message or call one trusted person today—even a short check-in counts. If things worsen, contact a helpline.",
          helplines: [],
          provider: "fallback",
        });
      }
      return res.json({
        emergency: false,
        reply: "I’m here with you. Let’s slow things down: what’s the biggest thing you’re dealing with right now? If you can, share one small step you can take in the next 10 minutes.",
        helplines: [],
        provider: "fallback",
      });
    }

    const safeHistory = Array.isArray(history) ? history : [];
    const openAiHistory = safeHistory
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content.trim() }));

    const systemPrompt =
      "You are a crisis support assistant. You are not a doctor and you are not a replacement for emergency services. " +
      "When the user is not in immediate danger, offer grounding, breathing guidance, and supportive next steps. " +
      "When the user expresses self-harm or suicide, respond with empathy and strongly encourage contacting local emergency services or a crisis helpline, and reaching out to a trusted person immediately. " +
      "Do not provide harmful instructions. Keep responses concise and actionable.";

    const openAiMessages = [
      { role: "system", content: systemPrompt },
      ...openAiHistory,
      { role: "user", content: userMessage },
    ];

    const reply = await callOpenAIChat({ messages: openAiMessages });
    return res.json({ emergency: false, reply, helplines: [], provider: "openai" });
  } catch (e) {
    return res.json({
      emergency: false,
      reply: "I’m here with you. If you feel unsafe or in immediate danger, please contact your local emergency number or a crisis helpline right now.",
      helplines: [],
      provider: "fallback",
    });
  }
});

// ----- Feedback (for admin) -----
app.post("/api/feedback", authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  await Feedback.create({ userId: req.userId || null, payload: req.body });
  res.status(201).json({ message: "Thank you for your feedback." });
});

// ----- Admin -----
app.get("/api/admin/users", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await User.find({ role: "student" }).select("name email college yearOfStudy blocked createdAt");
  res.json(
    list.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      college: u.college,
      yearOfStudy: u.yearOfStudy,
      blocked: u.blocked,
      createdAt: u.createdAt,
    }))
  );
});

app.post("/api/admin/users/:id/block", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.blocked = true;
  await user.save();
  res.json({ message: "User blocked" });
});

app.post("/api/admin/users/:id/unblock", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.blocked = false;
  await user.save();
  res.json({ message: "User unblocked" });
});

app.get("/api/admin/counselors", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await Counselor.find();
  res.json(list);
});
app.post("/api/admin/counselors", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { name, specialization } = req.body;
  const counselor = await Counselor.create({
    name,
    specialization: specialization || "General",
    available: true,
  });
  res.status(201).json(counselor);
});

app.get("/api/admin/reports", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await ReportedPost.find().sort({ createdAt: -1 });
  res.json(list);
});
app.get("/api/admin/activity", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await ActivityEntry.find().sort({ createdAt: -1 }).limit(100);
  res.json(list);
});
app.get("/api/admin/feedback", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const list = await Feedback.find().sort({ createdAt: -1 });
  res.json(list);
});
app.get("/api/admin/high-risk", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const highRisk = await Assessment.find({ risk: "high" }).sort({ createdAt: -1 });
  const userIds = [...new Set(highRisk.map((a) => a.userId))];
  const usersMap = new Map();
  if (userIds.length) {
    const users = await User.find({ _id: { $in: userIds } }).select("name");
    users.forEach((u) => usersMap.set(String(u._id), u.name));
  }
  res.json(
    highRisk.map((a) => ({
      ...a.toObject(),
      user: usersMap.get(String(a.userId)) || String(a.userId),
    }))
  );
});

app.get("/api/admin/stats", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const [usersCount, moodCount, assessCount, aptCount, postsCount] = await Promise.all([
    User.countDocuments({ role: "student" }),
    MoodEntry.countDocuments(),
    Assessment.countDocuments(),
    Appointment.countDocuments(),
    CommunityPost.countDocuments(),
  ]);
  res.json({
    users: usersCount,
    moodEntries: moodCount,
    assessments: assessCount,
    appointments: aptCount,
    posts: postsCount,
  });
});

app.post("/api/admin/resources", authMiddleware, requireAdmin, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return requireDb(req, res, () => {});
  const { type, title, content, url, category } = req.body;
  const resource = await Resource.create({
    type: type || "article",
    title,
    content: content || "",
    url: url || "",
    category: category || "General",
  });
  res.status(201).json(resource);
});

app.get("/", (req, res) => res.json({ status: "ok", message: "Mental Health API running" }));

async function start() {
  const dbConnected = await connectDB();

  if (!dbConnected) {
    console.warn("⚠️  Starting API without a database connection. Most routes will return 503 until MongoDB Atlas is reachable.");
  }

  // Seed admin, counselors, helplines, and basic resources if they don't exist
  if (dbConnected) {
    const adminEmail = "admin@campusmind.com";
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hash = await bcrypt.hash("admin123", 10);
      await User.create({
        name: "Admin",
        email: adminEmail,
        password: hash,
        role: "admin",
        blocked: false,
      });
      console.log("Seeded default admin user (admin@campusmind.com / admin123)");
    }

    const counselorCount = await Counselor.countDocuments();
    if (counselorCount === 0) {
      await Counselor.insertMany([
        { name: "Dr. Priya Sharma", specialization: "Anxiety & Stress", available: true },
        { name: "Rajesh Kumar", specialization: "Academic Pressure", available: true },
        { name: "Anita Desai", specialization: "Relationships & Loneliness", available: true },
      ]);
      console.log("Seeded default counselors");
    }

    const helplineCount = await Helpline.countDocuments();
    if (helplineCount === 0) {
      await Helpline.insertMany([
        { label: "iCall (India)", phone: "9152987821" },
        { label: "Vandrevala Foundation", phone: "1860-2662-345" },
        { label: "NIMHANS Helpline", phone: "080-46110007" },
        { label: "Snehi (India)", phone: "044-24640050" },
        { label: "Campus Counselor", phone: "011-2222-3333" },
        { label: "National Emergency", phone: "112" },
      ]);
      console.log("Seeded default helplines");
    }

    const resourceCount = await Resource.countDocuments();
    if (resourceCount === 0) {
      await Resource.insertMany([
        { type: "article", title: "Managing Exam Stress", content: "Practical strategies: break study sessions into 25-min blocks, prioritize sleep, and avoid all-nighters.", category: "Study Tips" },
        { type: "video", title: "5-Minute Breathing Exercise", url: "https://www.youtube.com/watch?v=tybOi4hjZFQ", category: "Meditation" },
        { type: "article", title: "Sleep Hygiene for Students", content: "Consistent sleep schedule, no screens 30 min before bed, and a cool dark room improve sleep quality.", category: "Wellness" },
        { type: "article", title: "Understanding Anxiety", content: "Anxiety is a normal response to stress. Learn to identify triggers and use grounding techniques.", category: "Mental Health" },
        { type: "video", title: "Guided Meditation for Students", url: "https://www.youtube.com/watch?v=inpok4MKVLM", category: "Meditation" },
        { type: "article", title: "Building Resilience", content: "Resilience is built through small daily habits: gratitude, movement, connection, and rest.", category: "Mental Health" },
        { type: "article", title: "Dealing with Academic Pressure", content: "Set realistic goals, celebrate small wins, and remember that grades don't define your worth.", category: "Study Tips" },
        { type: "video", title: "Progressive Muscle Relaxation", url: "https://www.youtube.com/watch?v=1nZEdqcGVzo", category: "Wellness" },
      ]);
      console.log("Seeded default resources");
    }
  }

  app.listen(PORT, () => console.log(`🚀 MindCare AI server running on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error("Failed to start server:", err);
});
