import { Route, Routes, useLocation } from 'react-router-dom';
import { Signpost } from 'lucide-react';
import NavBar from './components/NavBar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import { Login, Register, Forgot, Reset } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import EditProfile from './pages/EditProfile';
import Matches from './pages/Matches';
import Groups from './pages/Groups';
import GroupPage from './pages/GroupPage';
import Sessions from './pages/Sessions';
import Swaps from './pages/Swaps';
import SwapHow from './pages/SwapHow';
import Notifications from './pages/Notifications';
import Leaderboard from './pages/Leaderboard';
import Search from './pages/Search';
import Admin from './pages/Admin';
import { Empty } from './components/ui';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const bare = ['/login', '/register', '/forgot', '/reset'].includes(pathname); // full-screen sign-in pages
  return (
    <>
      <NavBar />
      <main>
        <Routes>
          <Route path="/" element={<ProtectedRoute role="guest"><Landing /></ProtectedRoute>} />
          <Route path="/login" element={<ProtectedRoute role="guest"><Login /></ProtectedRoute>} />
          <Route path="/register" element={<ProtectedRoute role="guest"><Register /></ProtectedRoute>} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/reset" element={<Reset />} />
          <Route path="/dashboard" element={<ProtectedRoute role="student"><Dashboard /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute role="student"><Profile /></ProtectedRoute>} />
          <Route path="/profile/edit" element={<ProtectedRoute role="student"><EditProfile /></ProtectedRoute>} />
          <Route path="/profile/:id" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/matches" element={<ProtectedRoute role="student"><Matches /></ProtectedRoute>} />
          <Route path="/groups" element={<ProtectedRoute><Groups /></ProtectedRoute>} />
          <Route path="/groups/:id" element={<ProtectedRoute><GroupPage /></ProtectedRoute>} />
          <Route path="/sessions" element={<ProtectedRoute role="student"><Sessions /></ProtectedRoute>} />
          <Route path="/swaps" element={<ProtectedRoute role="student"><Swaps /></ProtectedRoute>} />
          <Route path="/how-it-works" element={<SwapHow />} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
          <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute role="admin"><Admin /></ProtectedRoute>} />
          <Route path="/admin/:tab" element={<ProtectedRoute role="admin"><Admin /></ProtectedRoute>} />
          <Route path="*" element={<div className="page"><Empty icon={Signpost} text="Page not found." /></div>} />
        </Routes>
      </main>
      {user && !bare && <Footer />}
    </>
  );
}
