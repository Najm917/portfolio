// src/components/Login.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { login as authLogin, skipAuth } from "../store/authSlice";
import authService from "../appwrite/auth";

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { register, handleSubmit } = useForm();

  const [mode, setMode] = useState("password"); // "password" | "otp"
  const [otpSent, setOtpSent] = useState(false);
  const [otpUserId, setOtpUserId] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Email OR Mobile + Password Login
  const handlePasswordLogin = async (data) => {
    setError("");
    setLoading(true);
    try {
      const userData = await authService.login({
        identifier: data.identifier,
        password: data.password,
      });
      if (userData) {
        dispatch(authLogin(userData));
        navigate("/profile");
      }
    } catch (err) {
      setError(err.message || "Invalid email/mobile or password.");
    } finally {
      setLoading(false);
    }
  };

  // Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!otpEmail.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setLoading(true);
    try {
      const userId = await authService.sendEmailOTP(otpEmail.trim());
      setOtpUserId(userId);
      setOtpSent(true);
    } catch (err) {
      setError(err.message || "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!otpCode.trim()) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }
    setLoading(true);
    try {
      const userData = await authService.verifyEmailOTP({
        userId: otpUserId,
        secret: otpCode.trim(),
      });
      if (userData) {
        dispatch(authLogin(userData));
        navigate("/profile");
      }
    } catch (err) {
      setError(err.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  // Skip for Now
  const handleSkip = () => {
    dispatch(skipAuth());
    navigate("/");
  };

  return (
    <section className="w-full min-h-screen flex items-center justify-center px-4 pt-28 pb-16">
      <div className="w-full max-w-md bg-[#0f172a]/85 backdrop-blur-xl border border-white/15 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white">Welcome Back</h2>
          <p className="text-sm text-gray-400 mt-1">
            Sign in with Email or Mobile Number
          </p>
        </div>

        {/* Mode Switcher: Password vs OTP */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-xl mb-6 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode("password");
              setError("");
            }}
            className={`py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
              mode === "password"
                ? "bg-teal-400 text-[#0b1320]"
                : "text-gray-300 hover:text-white"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("otp");
              setError("");
            }}
            className={`py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
              mode === "otp"
                ? "bg-teal-400 text-[#0b1320]"
                : "text-gray-300 hover:text-white"
            }`}
          >
            Email OTP
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs text-center">
            {error}
          </div>
        )}

        {/* Password Form (Email OR Mobile) */}
        {mode === "password" ? (
          <form
            onSubmit={handleSubmit(handlePasswordLogin)}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Email or Mobile Number
              </label>
              <input
                type="text"
                placeholder="you@example.com or +919876543210"
                required
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
                {...register("identifier", { required: true })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
                {...register("password", { required: true })}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#0b1320] font-bold text-sm uppercase tracking-wider transition-all disabled:opacity-50"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        ) : (
          /* OTP Form */
          <div className="space-y-4">
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#0b1320] font-bold text-sm uppercase tracking-wider transition-all disabled:opacity-50"
                >
                  {loading ? "Sending OTP..." : "Send OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <p className="text-xs text-teal-300 text-center">
                  OTP sent to <strong>{otpEmail}</strong>
                </p>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Enter 6-Digit OTP
                  </label>
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-center tracking-widest text-base focus:outline-none focus:border-teal-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#0b1320] font-bold text-sm uppercase tracking-wider transition-all disabled:opacity-50"
                >
                  {loading ? "Verifying..." : "Verify & Login"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode("");
                  }}
                  className="w-full text-xs text-gray-400 hover:text-teal-400"
                >
                  Change Email / Resend
                </button>
              </form>
            )}
          </div>
        )}

        {/* Register Link & Skip Button */}
        <div className="mt-6 pt-5 border-t border-white/10 space-y-3 text-center">
          <p className="text-xs text-gray-400">
            Don&apos;t have an account?{" "}
            <Link
              to="/signup"
              className="text-teal-400 font-semibold hover:underline"
            >
              Register Now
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
