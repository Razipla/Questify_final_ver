// src/routes/signup.tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import UserDataForm from "../components/UserDataForm";
import { API_URL } from "../auth/constants";
import Swal from "sweetalert2";
import "../styles/Layout.css";


export default function Signup() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSignup(
    username: string,
    password: string,
    name: string,
    email: string,
    profileImage: string
  ) {
    if (!username.trim() || !password.trim() || !name.trim() || !email.trim()) {
      Swal.fire("Campos requeridos", "Llena los campos obligatorios.", "warning");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, name, email, profileImage }),
      });

      const json = await response.json();

      if (response.ok && json.body?.user && json.body?.accessToken) {
        auth.saveUser({ user: json.body.user, accessToken: json.body.accessToken });
        await Swal.fire("Cuenta creada", "¡Bienvenido a Questify!", "success");
        navigate("/profile");
      } else {
        const msg = json.body?.error || "Error al crear cuenta.";
        setErrorMessage(msg);
        Swal.fire("No se pudo registrar", msg, "error");
      }
    } catch (error) {
      setErrorMessage("Ocurrió un error al registrarse.");
      Swal.fire("Error de red", "Intenta nuevamente más tarde.", "error");
    }
  }

  return (
    <UserDataForm
      errorMessage={errorMessage}
      onSubmit={handleSignup}
      formTitle="Crear cuenta"
      buttonText="Registrarse"
    />
  );
}
