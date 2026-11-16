import { Routes, Route } from "react-router";
import Home from "./pages/Home/Home";
import BillSplit from "./pages/BillSplit/BillSplit";
import GroupSplit from "./pages/GroupSplit/GroupSplit";
import TripSplit from "./pages/TripSplit/TripSplit";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import NotFound from "./pages/NotFound/NotFound";
import Dashboard from "./pages/Dashboard/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import DashboardLayout from "./components/layouts/DashboardLayout";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/billsplit" element={<BillSplit />} />
      <Route path="/groupsplit" element={<GroupSplit />} />
      <Route path="/tripsplit" element={<TripSplit />} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><SignUp /></PublicRoute>} />
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;