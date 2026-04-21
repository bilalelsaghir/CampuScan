import { useState } from "react";
import api from "../APIs/api";
import "../styles/login.css";
import logo from "../icons/logo.png";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const res = await api.post("/auth/login", { email, password });

      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("role", res.data.role);
        localStorage.setItem("full_name", res.data.full_name);

        if (res.data.role === "admin") {
          window.location.href = "/admin";
        } else if (res.data.role === "teacher") {
          window.location.href = "/teacher";
        } else {
          window.location.href = "/student";
        }
      }
    } catch {
      setError("Invalid login");
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        {/* LOGO */}
        <div className="login-logo">
          <img src={logo} alt="CampuScan Logo" />
        </div>

       

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Login</button>
        </form>

        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}

export default Login;
