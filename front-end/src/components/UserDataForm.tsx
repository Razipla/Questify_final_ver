import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import "../styles/App.css";

interface UserDataFormProps {
  errorMessage: string;
  onSubmit: (
    username: string,
    password: string,
    name: string,
    email: string,
    profileImage: string
  ) => void;
  initialData?: {
    username: string;
    name: string;
    email?: string;
    profileImage?: string;
  };
  formTitle: string;
  buttonText: string;
}

const UserDataForm: React.FC<UserDataFormProps> = ({
  errorMessage,
  onSubmit,
  initialData,
  formTitle,
  buttonText,
}) => {
  const [name, setName] = useState(initialData?.name || "");
  const [username, setUsername] = useState(initialData?.username || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [email, setEmail] = useState(initialData?.email || "");
  const [profileImage, setProfileImage] = useState(
    initialData?.profileImage || ""
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setUsername(initialData.username);
      setEmail(initialData.email || "");
      setProfileImage(initialData.profileImage || "");
    }
  }, [initialData]);

  async function validationSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!username.trim() || !name.trim() || !email.trim()) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Todos los campos son obligatorios y no pueden contener solo espacios en blanco",
      });
      return;
    }

    if (password !== confirmPassword) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Las contraseñas no coinciden",
      });
      return;
    }

    setIsLoading(true);
    await onSubmit(username, password, name, email, profileImage);
    setIsLoading(false);
  }

  return (
    <form className="form" onSubmit={validationSubmit}>
      <h1>{formTitle}</h1>
      {errorMessage && <div className="errorMessage">{errorMessage}</div>}

      <label>Nombre</label>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <label>Nombre de usuario</label>
      <input
        type="text"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />

      <label>Email</label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      <label>Contraseña</label>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />

      <label>Confirmar Contraseña</label>
      <input
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
      />

      <label>URL de Imagen de Perfil</label>
      <input
        type="text"
        value={profileImage}
        onChange={(e) => setProfileImage(e.target.value)}
      />

      <button type="submit" disabled={isLoading}>
        {isLoading ? "Procesando..." : buttonText}
      </button>
    </form>
  );
};

export default UserDataForm;
