// back-end/app.js
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();
const http = require("http");
const { Server } = require("socket.io");

const authenticate = require("./Auth/authenticate");

const loginRoute = require("./routes/login");
const signupRoute = require("./routes/signup");
const refreshRoute = require("./routes/refreshToken");
const signoutRoute = require("./routes/signout");
const userRoutes = require("./routes/user");
const questRoutes = require("./routes/quest");
const commentRoutes = require("./routes/comment");
const roomRoutes = require("./routes/room");
const userSearchRoute = require("./routes/userSearch");
const notificationsRoute = require("./routes/notifications");
const messageRoutes = require("./routes/messageRoute");
const companionsRoutes = require("./routes/companions");
const projectRoutes = require("./routes/project");
const taskRoutes = require("./routes/task");

const Message = require("./schema/message");
const Notification = require("./schema/notification");
const Room = require("./schema/room"); // usa roomId  (no ObjectId) socket.io 

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:5174"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  },
});

mongoose
  .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log(" Connected to MongoDB"))
  .catch((err) => console.error(" MongoDB connection failed", err));

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    credentials: true,
  })
);
app.use(express.json());

// Públicas
app.use("/api/login", loginRoute);
app.use("/api/signup", signupRoute);
app.use("/api/refresh-token", refreshRoute);
app.use("/api/signout", signoutRoute);
app.use("/api", userSearchRoute);

// Protegidas
app.use("/api/user", authenticate, userRoutes);
app.use("/api/quests", authenticate, questRoutes);
app.use("/api/comments", authenticate, commentRoutes);
app.use("/api/room", authenticate, roomRoutes);
app.use("/api/messages", authenticate, messageRoutes);
app.use("/api/notifications", authenticate, notificationsRoute);
app.use("/api/companions", authenticate, companionsRoutes);
app.use("/api/projects", authenticate, projectRoutes);
app.use("/api/tasks", authenticate, taskRoutes);

// --- Socket.IO
io.on("connection", (socket) => {
  console.log(" Usuario conectado");

  // Unirse a la sala personal para notificaciones push
  socket.on("joinUser", ({ userId }) => {
    if (userId) socket.join(`user:${userId}`);
  });

  // Unirse a la sala de chat (por roomId)
  socket.on("join", ({ room }) => socket.join(room));

  // Nuevo mensaje de chat
  socket.on("newMessage", async (message) => {
    try {
      // message: { content, sender (username), senderId, timestamp, room }
      const saved = await new Message({
        content: message.content,
        sender: message.sender,     
        timestamp: message.timestamp,
        roomId: message.room,
      }).save();

      // Buscar la sala por roomId (NO findById)
      const roomDoc = await Room.findOne({ roomId: message.room }).lean();
      const participants = (roomDoc?.participants || []).map(String);

      // Notificar a todos exepto al emisor 
      const recipients = participants.filter((uid) => uid !== String(message.senderId));

      for (const uid of recipients) {
        const notif = await Notification.create({
          user: uid,
          type: "message",
          title: "Nuevo mensaje",
          message: "Has recibido un nuevo mensaje",
          meta: { roomId: String(message.room) },
          read: false,
        });
        io.to(`user:${uid}`).emit("notification", notif);
      }

      // Entregar el mensaje a la sala
      io.to(message.room).emit("messageReceived", saved);
    } catch (err) {
      console.error("newMessage error:", err);
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`✅ http://localhost:${PORT}`));
