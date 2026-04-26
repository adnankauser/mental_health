import mongoose from "mongoose";

const { Schema } = mongoose;

// ----- User & Auth -----
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    college: { type: String, default: "" },
    yearOfStudy: { type: String, default: "" },
    role: { type: String, enum: ["student", "admin"], default: "student" },
    trustedContact: { type: String, default: "" },
    blocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const otpSchema = new Schema(
  {
    email: { type: String, required: true, index: true },
    otp: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

// ----- Counselors & Appointments -----
const counselorSchema = new Schema(
  {
    name: { type: String, required: true },
    specialization: { type: String, default: "General" },
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const appointmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    counselorId: { type: Schema.Types.ObjectId, ref: "Counselor", required: true },
    counselorName: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    mode: { type: String, default: "chat" },
    anonymous: { type: Boolean, default: false },
    status: { type: String, default: "scheduled" },
  },
  { timestamps: true }
);

// ----- Mood & Assessment -----
const moodEntrySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    mood: { type: Number, default: 5 },
    stress: { type: Number, default: 5 },
    sleepHours: { type: Number, default: 7 },
    workload: { type: Number, default: 5 },
  },
  { timestamps: true }
);

const assessmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    score: { type: Number, required: true },
    risk: { type: String, enum: ["low", "moderate", "high"], required: true },
    nextSteps: { type: String, required: true },
    answers: { type: [Number], default: [] },
  },
  { timestamps: true }
);

// ----- Community -----
const communityPostSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    topic: { type: String, default: "General" },
    content: { type: String, default: "" },
  },
  { timestamps: true }
);

const commentSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "CommunityPost", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, default: "" },
  },
  { timestamps: true }
);

const postLikeSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "CommunityPost", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const reportedPostSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "CommunityPost", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, default: "" },
  },
  { timestamps: true }
);

// ----- Resources & Helplines -----
const resourceSchema = new Schema(
  {
    type: { type: String, default: "article" },
    title: { type: String, required: true },
    content: { type: String, default: "" },
    url: { type: String, default: "" },
    category: { type: String, default: "General" },
  },
  { timestamps: true }
);

const helplineSchema = new Schema(
  {
    label: { type: String, required: true },
    phone: { type: String, required: true },
  },
  { timestamps: true }
);

// ----- Activity & Feedback -----
const activityEntrySchema = new Schema(
  {
    type: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    contact: { type: String },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const feedbackSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    payload: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
export const Otp = mongoose.model("Otp", otpSchema);
export const Counselor = mongoose.model("Counselor", counselorSchema);
export const Appointment = mongoose.model("Appointment", appointmentSchema);
export const MoodEntry = mongoose.model("MoodEntry", moodEntrySchema);
export const Assessment = mongoose.model("Assessment", assessmentSchema);
export const CommunityPost = mongoose.model("CommunityPost", communityPostSchema);
export const Comment = mongoose.model("Comment", commentSchema);
export const PostLike = mongoose.model("PostLike", postLikeSchema);
export const ReportedPost = mongoose.model("ReportedPost", reportedPostSchema);
export const Resource = mongoose.model("Resource", resourceSchema);
export const Helpline = mongoose.model("Helpline", helplineSchema);
export const ActivityEntry = mongoose.model("ActivityEntry", activityEntrySchema);
export const Feedback = mongoose.model("Feedback", feedbackSchema);

