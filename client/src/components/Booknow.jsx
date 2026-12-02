import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../config/Api";
import { toast } from "react-hot-toast";
import { useAuth, getDashboardPathForRole } from "../context/AuthContext";

const Booknow = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const formSubmitKro = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await api.post("/auth/login", { email, password });
      const userData = res.data.data;
      const token = res.data.token;

      login(userData, token);
      toast.success(res.data.message || "Login successful!");

      navigate(getDashboardPathForRole(userData?.role));

      setEmail("");
      setPassword("");
    } catch (error) {
      console.error("Login Error:", error);
      toast.error(
        `Error: ${error.response?.status || error.message} | ${
          error.response?.data?.message || "Login failed"
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <section
        className="min-h-[calc(100vh-4rem)] w-full bg-no-repeat bg-center bg-cover relative flex flex-col lg:flex-row items-center justify-center gap-8 px-4 py-12 text-white"
        style={{
          backgroundImage: `url("/images/wedding-mandap.webp")`,
        }}
      >
        <div className="absolute inset-0 bg-black/55 z-0"></div>

        <div className="z-10 text-center lg:text-left max-w-xl px-4">
          <h1 className="text-3xl sm:text-5xl font-bold mb-4 drop-shadow-lg">
            Har Khushi, Har Budget Mein.
          </h1>
          <p className="text-base md:text-lg text-stone-100 drop-shadow">
            Login to manage your family events, vendor bookings, quotations, and payments in one place.
          </p>
        </div>

        <div className="backdrop-blur-md bg-white/15 p-8 sm:p-10 rounded-2xl w-full max-w-md text-white shadow-xl border border-white/25 z-10">
          <h2 className="text-2xl font-bold mb-4 text-center">Login to Continue</h2>
          <form className="space-y-4" onSubmit={formSubmitKro}>
            <div>
              <label className="block text-sm mb-1">Email</label>
              <input
                name="email"
                type="email"
                onChange={(e) => setEmail(e.target.value)}
                value={email}
                className="w-full px-4 py-2.5 rounded-lg bg-white/15 border border-white/30 text-white placeholder-white/60 focus:outline-none focus:border-orange-400"
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Password</label>
              <input
                name="password"
                type="password"
                onChange={(e) => setPassword(e.target.value)}
                value={password}
                className="w-full px-4 py-2.5 rounded-lg bg-white/15 border border-white/30 text-white placeholder-white/60 focus:outline-none focus:border-orange-400"
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white py-2.5 rounded-lg font-semibold transition disabled:opacity-60"
            >
              {submitting ? "Logging in..." : "Login"}
            </button>
          </form>
          <div className="text-center text-sm mt-4">
            Don’t have an account?{" "}
            <Link to="/register" className="text-orange-300 font-semibold hover:underline">
              Register
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Booknow;
