// In-memory store (replace with MongoDB in production)
export const users = [];
export const counselors = [
  { id: "c1", name: "Dr. Priya Sharma", specialization: "Anxiety & Stress", available: true },
  { id: "c2", name: "Rajesh Kumar", specialization: "Academic Pressure", available: true },
  { id: "c3", name: "Anita Desai", specialization: "Relationships & Loneliness", available: true },
];
export const moodEntries = [];
export const assessments = [];
export const appointments = [];
export const communityPosts = [];
export const comments = []; // { id, postId, userId, content, createdAt }
export const postLikes = []; // { postId, userId }
export const reportedPosts = []; // { postId, userId, reason }
export const resources = [
  { id: "r1", type: "article", title: "Managing Exam Stress", content: "Tips for students...", category: "Study Tips" },
  { id: "r2", type: "video", title: "5-Minute Breathing Exercise", url: "#", category: "Meditation" },
  { id: "r3", type: "article", title: "Sleep Hygiene for Students", content: "Improve your sleep...", category: "Articles" },
];
export const helplines = [
  { label: "National Helpline", phone: "1800-123-000" },
  { label: "Campus Counselor", phone: "011-2222-3333" },
];
export const activityLog = [];
export const feedbackList = [];
export const otpStore = {}; // email -> { otp, expiresAt }

export function findUserByEmail(email) {
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}
export function findUserById(id) {
  return users.find((u) => u.id === id);
}
export function addUser(user) {
  users.push(user);
  return user;
}
export function getCommentsForPost(postId) {
  return comments.filter((c) => c.postId === postId).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}
export function getLikesCount(postId) {
  return postLikes.filter((l) => l.postId === postId).length;
}
export function hasUserLiked(postId, userId) {
  return postLikes.some((l) => l.postId === postId && l.userId === userId);
}
