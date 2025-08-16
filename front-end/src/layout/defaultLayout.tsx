import React from "react";
import { Outlet } from "react-router-dom";
import "../styles/Layout.css";

const DefaultLayout: React.FC = () => {
  return (
    <div className="layout-container">
      <header className="header">
        <h1>Questify</h1>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default DefaultLayout;
