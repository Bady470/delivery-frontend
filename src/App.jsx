import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import PerfilCamionero from './pages/PerfilCamionero';
import Camiones from "./pages/Camiones";
import Paquetes from "./pages/Paquetes";
import Camioneros from "./pages/Camioneros";

export default function App() {
  return (
    <Router>
      <Routes>

        <Route path="/login" element={<Login />} />

        <Route path="/dashboard" element={<AdminDashboard />} />
        <Route path="/camiones" element={<Camiones />} />
        <Route path="/paquetes" element={<Paquetes />} />
        <Route path="/camioneros" element={<Camioneros />} />

        {/* camionero */}
       

        {/* fallback */}
        <Route path="*" element={<Login />} />
         <Route path="/camionero" element={<PerfilCamionero />} />

        
    

      </Routes>
    </Router>
  );
}
