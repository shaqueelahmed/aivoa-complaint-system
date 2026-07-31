import { useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  logComplaint,
  editComplaint,
  extractFromDocument,
  pushUserMessage,
} from "../store/complaintSlice";

export default function AICopilot() {
  const dispatch = useDispatch();
  const { complaintId, chatLog, status } = useSelector((s) => s.complaint);
  const [input, setInput] = useState("");
  const fileRef = useRef(null);

  const handleSend = () => {
    if (!input.trim()) return;
    dispatch(pushUserMessage(input));

    // If a complaint already exists, natural-language messages are treated
    // as EDITS. If none exists yet, the first message LOGS a new complaint.
    if (complaintId) {
      dispatch(editComplaint({ complaintId, prompt: input }));
    } else {
      dispatch(logComplaint(input));
    }
    setInput("");
  };

  const handleFile = (file) => {
    if (!file) return;
    dispatch(pushUserMessage(`📎 Uploaded: ${file.name}`));
    dispatch(extractFromDocument(file));
  };

  return (
    <div className="panel">
      <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
        ✨ AI Complaint Intake Assistant
        <span
          style={{
            marginLeft: "auto",
            fontSize: 11,
            background: "#e0e7ff",
            color: "#3730a3",
            padding: "2px 8px",
            borderRadius: 10,
            fontWeight: 700,
          }}
        >
          BETA
        </span>
      </h2>

      <div
        className="dropzone"
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files[0]);
        }}
      >
        📤 Drag &amp; drop complaint document here
        <br />
        or <span style={{ color: "#2563eb", fontWeight: 600 }}>click to browse</span>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.txt,.eml"
          hidden
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>

      <div
        style={{
          fontSize: 12,
          background: "#f0fdf4",
          color: "#166534",
          padding: "8px 12px",
          borderRadius: 8,
          marginBottom: 14,
        }}
      >
        ℹ️ Supported formats: PDF, TXT, EML · Max file size: 10MB
      </div>

      <div className="chat-window">
        {chatLog.length === 0 && (
          <div>
            🤖 Upload a complaint document, or type a complaint below (e.g. "Apollo Pharmacy
            reported discolored capsules in Amoxicillin 500mg, batch AMX240501"). I'll extract
            the details and populate the form for you.
          </div>
        )}
        {chatLog.map((m, i) => (
          <div
            key={i}
            style={{
              marginBottom: 8,
              textAlign: m.role === "user" ? "right" : "left",
              color: m.role === "user" ? "#1e3a8a" : "#1f2937",
            }}
          >
            <strong>{m.role === "user" ? "You" : "AI"}:</strong> {m.text}
          </div>
        ))}
        {status === "loading" && <div>⏳ Analyzing and extracting details...</div>}
      </div>

      <div className="chat-input-row">
        <input
          placeholder="Ask me anything about this complaint..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <button className="send-btn" onClick={handleSend}>
          ➤
        </button>
      </div>
      <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 6 }}>
        AI responses may contain errors. Please verify information.
      </div>
    </div>
  );
}
