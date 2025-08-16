import { useAuth } from "../auth/AuthProvider";
import { useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";
import "../styles/Layout.css";
import "../styles/index.css";

export default function Profile() {
  const auth = useAuth();
  const navigate = useNavigate();

  async function logout() {
    const { isConfirmed } = await Swal.fire({
      title: "¿Cerrar sesión?",
      text: "Tendrás que iniciar sesión nuevamente.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, salir",
      cancelButtonText: "Cancelar",
    });
    if (!isConfirmed) return;

    auth.logout();
    navigate("/");
    Swal.fire("Sesión cerrada", "Has salido correctamente.", "success");
  }

  return (
    <div className="portal-content">
      <div className="tabs-row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Mi Perfil</h2>
        <div className="row gap-8">
          <Link to="/update-profile" className="btn btn-primary">Editar perfil</Link>
          <button className="btn btn-danger" onClick={logout}>Cerrar sesión</button>
        </div>
      </div>

      <div className="quest-card">
        <div className="row gap-16">
          <img
            src={auth.user?.profileImage || "https://via.placeholder.com/100"}
            alt="Foto de perfil"
            className="avatar"
            style={{ width: 80, height: 80 }}
          />
          <div>
            <p><strong>Nombre:</strong> {auth.user?.name}</p>
            <p><strong>Usuario:</strong> @{auth.user?.username}</p>
            <p className="muted"><strong>Email:</strong> {auth.user?.email}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
