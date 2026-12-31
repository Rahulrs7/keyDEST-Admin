import { Routes, Route, Navigate } from "react-router-dom";

import AuthProvider from "./context/AuthContextProvider";
import { useAuth } from "./context/useAuth";

import AdminLayout from "./layouts/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import TypingTests from "./pages/TypingTests";
import Paragraphs from "./pages/Paragraphs";
// import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Subscriptions from "./pages/Subscriptions";
import Payments from "./pages/Payments";
import ExamCategories from "./pages/ExamCategories";
import Coupons from "./pages/Coupons";

function PublicLogin() {
const { admin, loading } = useAuth();

if (loading) {
return <div className="auth-loading">Checking authentication...</div>;
}

return admin ? <Navigate to="/dashboard" replace /> : <Login />;
}

function AppRoutes() {
return (
<Routes>
<Route path="/login" element={<PublicLogin />} />

  <Route element={<ProtectedRoute />}>
    <Route element={<AdminLayout />}>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/users" element={<Users />} />
      <Route path="/tests" element={<TypingTests />} />
      <Route
  path="/exam-categories"
  element={<ExamCategories />}
/>
      <Route path="/paragraphs" element={<Paragraphs />} />
      {/* <Route path="/analytics" element={<Analytics />} /> */}
      <Route path="/subscriptions" element={<Subscriptions />} />
      <Route path="/payments" element={<Payments />} />
          <Route path="/coupons" element={<Coupons />} />
      <Route path="/settings" element={<Settings />} />
      
    </Route>
  </Route>

  <Route path="*" element={<Navigate to="/dashboard" replace />} />
</Routes>

);
}

function App() {
return (
<AuthProvider>
<AppRoutes />
</AuthProvider>
);
}

export default App;