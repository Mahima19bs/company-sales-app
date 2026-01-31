import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { IoMdAttach } from "react-icons/io";
import "./Chat.css";

/* ---------- SOCKET ---------- */
const socket = io("http://localhost:4000", {
  transports: ["websocket"],
});

const Chat = () => {
  /* ---------- AUTH (FROM OTP VERIFY RESPONSE) ---------- */
  // In real app, store this in localStorage after /welcome/verify-otp
  const currentUserId = localStorage.getItem("userId");

  /* ---------- STATES ---------- */
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");

  /* ---------- ROOM ID ---------- */
  const roomId =
    selectedUser &&
    [currentUserId, selectedUser._id].sort().join("_");

  /* =====================================================
     ================= FETCH USERS ========================
     ===================================================== */
  useEffect(() => {
    fetch("http://localhost:4000/users")
      .then((res) => res.json())
      .then((data) => {
        // remove current user from left panel
        const filtered = data.filter(
          (u) => u._id !== currentUserId
        );
        setUsers(filtered);
      });
  }, [currentUserId]);

  /* =====================================================
     =========== JOIN ROOM + LOAD HISTORY =================
     ===================================================== */
  useEffect(() => {
    if (!roomId) return;

    socket.emit("join_room", roomId);

    fetch(`http://localhost:4000/messages/${roomId}`)
      .then((res) => res.json())
      .then((data) => setMessages(data));
  }, [roomId]);

  /* =====================================================
     ================= RECEIVE MESSAGE ====================
     ===================================================== */
  useEffect(() => {
    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    return () => socket.off("receive_message");
  }, []);

  /* =====================================================
     ================= SEND MESSAGE =======================
     ===================================================== */
  const sendMessage = () => {
    if (!message.trim() || !selectedUser) return;

    socket.emit("send_message", {
      senderId: currentUserId,
      receiverId: selectedUser._id,
      roomId,
      text: message,
    });

    setMessage("");
  };

  /* =====================================================
     ================= FILE UPLOAD ========================
     ===================================================== */
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedUser) return;

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("http://localhost:4000/upload", {
      method: "POST",
      body: formData,
    });

    const { fileUrl } = await res.json();

    socket.emit("send_message", {
      senderId: currentUserId,
      receiverId: selectedUser._id,
      roomId,
      fileUrl,
    });
  };

  /* =====================================================
     ===================== UI =============================
     ===================================================== */
  return (
    <div className="chat-container">
      {/* LEFT PANEL */}
      <div className="left-section">
        <h4 style={{ padding: "10px" }}>Users</h4>
        {users.map((user) => (
          <div
            key={user._id}
            style={{
              padding: "10px",
              cursor: "pointer",
              background:
                selectedUser?._id === user._id
                  ? "#e6e6fa"
                  : "transparent",
            }}
            onClick={() => setSelectedUser(user)}
          >
            {user.name || user.email}
          </div>
        ))}
      </div>

      {/* RIGHT PANEL */}
      <div className="right-section">
        {/* TOP */}
        <div className="top-section">
          {selectedUser
            ? selectedUser.name || selectedUser.email
            : "Select a user"}
        </div>

        {/* CHAT BODY */}
        <div className="chat-body">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`message ${
                msg.senderId === currentUserId
                  ? "sent"
                  : "received"
              }`}
            >
              {msg.text && <p>{msg.text}</p>}

              {msg.fileUrl && (
                <img
                  src={msg.fileUrl}
                  alt="attachment"
                  style={{ maxWidth: "200px" }}
                />
              )}

              <span className="time">
                {new Date(msg.createdAt).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>

        {/* BOTTOM */}
        {selectedUser && (
          <div className="bottom-chat">
            <label className="width-div">
              <IoMdAttach />
              <input
                type="file"
                hidden
                onChange={handleFileUpload}
              />
            </label>

            <input
              className="bottom-input-box"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && sendMessage()
              }
              placeholder="Type a message"
            />

            <span className="width-div send-btn" onClick={sendMessage}>
              ▶️
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
