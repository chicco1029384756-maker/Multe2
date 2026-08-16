import { Routes, Route } from "react-router-dom";
import PlayerWelcome from "./PlayerWelcome";
import PlayerView from "./PlayerView";
import AdminGate from "./AdminGate";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PlayerWelcome />} />
      <Route path="/giocatore" element={<PlayerView />} />
      <Route path="/admin" element={<AdminGate />} />
    </Routes>
  );
}
