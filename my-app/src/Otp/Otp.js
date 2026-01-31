import { useState, useRef } from "react";
import "./Otp.css";
import { useNavigate } from "react-router-dom";

function Otp({ email }) {
  const [otp, setOtp] = useState(Array(6).fill(""));
  const inputRef = useRef([]);
  const navigate = useNavigate();

  const handleChange = (val, i) => {
    if (!/^\d?$/.test(val)) return;

    const newOtp = [...otp];
    newOtp[i] = val;
    setOtp(newOtp);

    if (val && i < 5) {
      inputRef.current[i + 1].focus();
    }
  };

  const handleKeyDown = (e, i) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) {
      inputRef.current[i - 1].focus();
    }
  };

  const verifyOtp = async () => {
    const otpValue = otp.join("");

    if (otpValue.length !== 6) {
      alert("Enter complete OTP");
      return;
    }

    const response = await fetch(
      "http://localhost:4000/welcome/verify-otp",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          otp: otpValue,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "OTP verification failed");
      return;
    }

    // ✅ SAVE AUTH DATA
    localStorage.setItem("token", data.token);
    localStorage.setItem("userId", data.userId);
    localStorage.setItem("email", email);

    // ✅ GO TO CHAT
    navigate("/chat");
  };

  return (
    <div className="chat-app">
      <div className="login-box">
        <div className="Inside-styling">
          <h1>OTP verification code sent to your mail id</h1>
          <h6>{email}</h6>

          <div className="flex">
            {otp.map((v, i) => (
              <input
                key={i}
                ref={(el) => (inputRef.current[i] = el)}
                className="inputWidth"
                type="text"
                maxLength="1"
                value={otp[i]}
                onChange={(e) => handleChange(e.target.value, i)}
                onKeyDown={(e) => handleKeyDown(e, i)}
              />
            ))}
          </div>

          <button className="verifyButon" onClick={verifyOtp}>
            Verify
          </button>
        </div>
      </div>
    </div>
  );
}

export default Otp;
