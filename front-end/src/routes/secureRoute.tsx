import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";

export default function SecureRoute() {
  const { user } = useAuth();

  // Si no hay sesión, fuesra al login
  if (!user) return <Navigate to="/" replace />;

  // Si hay sesión, renderiza las rutas hijs
  return <Outlet />;
}
