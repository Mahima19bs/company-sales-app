import React, { useState } from "react";

function Welcome({ hideMe }) {
  const [mail, setMail] = useState("");
  const [error, setError] = useState(false);
  const [validation, setErrorValidation] = useState(false);

  const handleSend = async () => {
    if (mail === "") {
      setError(true);
      return;
    }

    if (!mail.endsWith("@gmail.com")) {
      setErrorValidation(true);
      return;
    }
    else{
    hideMe(mail);

    const payload = { email: mail };
   
    try {
      const response = await fetch("http://localhost:4000/welcome/otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      console.log(data);
    } catch (err) {
      console.log("Error", err);
    }
  };
}

  return (
    <div className="chat-app">
      <div className="login-box">
        <div className="Inside-styling">
          <h1>Welcome to chat App</h1>
          <h6>Enter your mail id to continue</h6>

          <input
            className="input-box"
            placeholder="enter email-id"
            type="text"
            value={mail}
            onChange={(e) => setMail(e.target.value)}
          />

          <button className="login-send-button" onClick={handleSend}>
            Send Verification Code
          </button>

          {error && <p className="error">Enter Email</p>}
          {validation && <p className="error">Email should end with @gmail.com</p>}
          {mail.length < 5 && <p className="error">Email must have 5+ letters</p>}
        </div>
      </div>
    </div>
  );
}

export default Welcome;
