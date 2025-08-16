import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useSearchParams } from "react-router-dom";
import { io, Socket } from "socket.io-client";
import axios from "axios";
import Swal from "sweetalert2";
import "../styles/Chat.css";

let socket: Socket | null = null;

interface Message {
  content: string;
  sender: string;  
  timestamp: string;
}

export default function Chat() {
  const auth = useAuth();
  const [searchParams] = useSearchParams();
  const room = searchParams.get("room");
  const recipient = searchParams.get("user");

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) {
      try {
        socket = io("/", { path: "/socket.io", transports: ["websocket"] });
      } catch {
        Swal.fire("Error", "No se pudo iniciar la conexión de chat.", "error");
      }
    }
  }, []);

  // Cargar mensajes y unirse al room
  useEffect(() => {
    if (!room) {
      Swal.fire("Sala inválida", "Falta el parámetro de sala.", "warning");
      return;
    }
    if (!auth.accessToken) {
      Swal.fire("Sesión requerida", "Inicia sesión para chatear.", "info");
      return;
    }
    if (!socket) return;

    socket.emit("join", { room });

    axios
      .get(`/api/messages/${room}`, {
        headers: { Authorization: `Bearer ${auth.accessToken}` },
      })
      .then((res) => {
        if (Array.isArray(res.data.body)) setMessages(res.data.body);
      })
      .catch(() => {
        Swal.fire("Error", "No se pudieron cargar los mensajes.", "error");
      });

    function onMessage(message: Message) {
      setMessages((prev) => {
        if (prev.some((m) => m.timestamp === message.timestamp && m.content === message.content))
          return prev;
        return [...prev, message];
      });
    }

    socket.on("messageReceived", onMessage);
    return () => {
      socket?.off("messageReceived", onMessage);
    };
  }, [room, auth.accessToken]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSendMessage() {
    if (!socket) {
      await Swal.fire("Conexión perdida", "Reconecta e intenta de nuevo.", "error");
      return;
    }
    if (!newMessage.trim()) {
      await Swal.fire("Mensaje vacío", "Escribe un mensaje antes de enviar.", "warning");
      return;
    }

    const senderUsername = auth.user?.username ?? "Anonymous";
    const senderId = (auth.user as any)?._id || (auth.user as any)?.id;

    const message: Message = {
      content: newMessage.trim(),
      sender: senderUsername,
      timestamp: new Date().toISOString(), // ISO evita colisiones
    };

    socket.emit("newMessage", { ...message, senderId, room });
    setMessages((prev) => [...prev, message]);
    setNewMessage("");
  }

  return (
    <div className="chat-container">
      <h2>Chat with {recipient ?? "..."}</h2>
      <div className="messages">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`message ${msg.sender === auth.user?.username ? "sent" : "received"}`}
          >
            <div className="content">{msg.content}</div>
            <div className="meta">
              <span>{msg.sender}</span>
              <span>{new Date(msg.timestamp).toLocaleString()}</span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef}></div>
      </div>
      <div className="new-message">
        <input
          type="text"
          placeholder="Type your message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
        />
        <button onClick={handleSendMessage}>Send</button>
      </div>
    </div>
  );
}
