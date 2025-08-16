import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";

import Login from "./routes/login";
import Signup from "./routes/signup";
import SecureRoute from "./routes/secureRoute";
import Profile from "./routes/profile";
import UpdateProfile from "./routes/updateProfile"
import Quests from "./routes/quests";
import Chat from "./routes/chat";
import UserSearch from "./routes/userSearch";
import { AuthProvider } from "./auth/AuthProvider";
import PortalLayout from "./layout/portalLayout";

function LayoutWithOutlet() {
  return (
    <PortalLayout>
      <Outlet />
    </PortalLayout>
  );
}

const router = createBrowserRouter([
  { path: "/", element: <Login /> },
  { path: "/signup", element: <Signup /> },

  {
    path: "/",
    element: <SecureRoute />, // protege todo lo de abajo
    children: [
      {
        element: <LayoutWithOutlet />, // <-- envuelve rutas con layout
        children: [
          { path: "/profile", element: <Profile /> },
          { path: "/update-profile", element: <UpdateProfile /> },
          { path: "/quests", element: <Quests /> },
          { path: "/chat", element: <Chat /> }, 
          { path: "/search", element: <UserSearch /> },
        ],
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);