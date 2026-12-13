// src/components/Signup.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { login as authLogin, skipAuth } from "../store/authSlice";
import authService from "../appwrite/auth";

export default function Signup() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { register, handleSubmit } = useForm();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (data) => {
    setError("");
    setLoading(true);
    try {
      const userData = await authService.createAccount(data);
      if (userData) {
        dispatch(authLogin(userData));
        navigate("/profile");
      }
    } catch (err) {
      setError(err.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    dispatch(skipAuth());
    navigate("/");
  };

  return (
    <section className="w-full min-h-screen flex items-center justify-center px-4 pt-28 pb-16">
      <div className="w-full max-w-md bg-[#0f172a]/85 backdrop-blur-xl border border-white/15 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white">Create Account</h2>
          <p className="text-sm text-gray-400 mt-1">
            Register to set up your personal profile
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(handleSignup)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              placeholder="Najmuddin"
              required
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
              {...register("name", { required: true })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              required
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
              {...register("email", { required: true })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Mobile Number{" "}
              <span className="text-teal-400">(Used for Login too)</span>
            </label>
            <input
              type="tel"
              placeholder="+919876543210"
              required
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
              {...register("mobile", { required: true })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Password (Min 8 characters)
            </label>
            <input
              type="password"
              placeholder="••••••••"
              minLength={8}
              required
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
              {...register("password", { required: true, minLength: 8 })}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#0b1320] font-bold text-sm uppercase tracking-wider transition-all disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10 space-y-3 text-center">
          <p className="text-xs text-gray-400">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-teal-400 font-semibold hover:underline"
            >
              Sign In
            </Link>
          </p>

          <button
            type="button"
            onClick={handleSkip}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-gray-300 hover:text-white text-xs font-semibold uppercase tracking-wider transition-all"
          >
            Skip for Now (Continue as Guest)
          </button>
        </div>
      </div>
    </section>
  );
}
