import { useState } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import "./App.css";
import Otp from "./Otp/Otp";
import Welcome from "./Welcome/Welcome";
import Chat from "./Chat/Chat";

function App() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleWelcomeSubmit = (mail) => {
    setEmail(mail);
    navigate("/otp");
  };

  return (
    <Routes>
      <Route
        path="/"
        element={<Welcome hideMe={handleWelcomeSubmit} />}
      />
      <Route path="/otp" element={<Otp email={email} />} />
      <Route path="/chat" element={<Chat />} />
    </Routes>
  );
}

export default App;
