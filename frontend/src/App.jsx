import "./App.css";
import HomePage from "./pages/HomePage.jsx";
import KioskDashboard from "./pages/KioskDashboard.jsx";

export default function App() {
  const isKiosk =
    window.location.pathname === "/kiosk" ||
    new URLSearchParams(window.location.search).get("view") === "kiosk";

  return isKiosk ? <KioskDashboard /> : <HomePage />;
}