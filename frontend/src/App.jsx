import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { MoodProvider } from "./context/MoodContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import CrisisPopup from "./components/CrisisPopup";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import Assessment from "./pages/Assessment";
import Chat from "./pages/Chat";
import Counseling from "./pages/Counseling";
import Community from "./pages/Community";
import Emergency from "./pages/Emergency";
import Resources from "./pages/Resources";
import Admin from "./pages/Admin";
import Planner from "./pages/Planner";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MoodProvider>
          <CrisisPopup />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/emergency" element={<Emergency />} />
            <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
            <Route path="/assessment" element={<ProtectedRoute><Layout><Assessment /></Layout></ProtectedRoute>} />
            <Route path="/chat" element={<ProtectedRoute><Layout><Chat /></Layout></ProtectedRoute>} />
            <Route path="/counseling" element={<ProtectedRoute><Layout><Counseling /></Layout></ProtectedRoute>} />
            <Route path="/community" element={<ProtectedRoute><Layout><Community /></Layout></ProtectedRoute>} />
            <Route path="/planner" element={<ProtectedRoute><Layout><Planner /></Layout></ProtectedRoute>} />
            <Route path="/resources" element={<ProtectedRoute><Layout><Resources /></Layout></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><Layout><Admin /></Layout></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </MoodProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
