import { Routes, Route } from "react-router";
import Home from "./pages/Home/Home";
import BillSplit from "./pages/BillSplit/BillSplit";
import GroupSplit from "./pages/GroupSplit/GroupSplit";
import TripSplit from "./pages/TripSplit/TripSplit";
import NotFound from "./pages/NotFound/NotFound";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/billsplit" element={<BillSplit />} />
      <Route path="/groupsplit" element={<GroupSplit />} />
      <Route path="/tripsplit" element={<TripSplit />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;