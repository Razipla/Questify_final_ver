// src/types/types.ts

export interface AuthResponse {
  body: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
}

export interface AuthResponseError {
  body: {
    error: string;
  };
}

export interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  profileImage?: string;
}

export interface AccessTokenResponse {
  statusCode: number;
  body: {
    accessToken: string;
  };
  error?: string;
}

// Tipo para el contexto de autenticación
export interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  saveUser: (body: { user: User; accessToken: string }) => void;
  logout: () => void;
  getAccessToken: () => string | null;
}
