// src/pages/ProfilePage.jsx
import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { login as authLogin, logout as authLogout } from "../store/authSlice";
import authService from "../appwrite/auth";

export default function ProfilePage() {
  const { status, userData } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [dob, setDob] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!status && !userData) {
      navigate("/login");
      return;
    }
    if (userData) {
      setName(userData.name || "");
      setMobile(userData.mobile || "");
      setDob(userData.dob || "");
      setPreviewUrl(userData.avatarUrl || "");
    }
  }, [status, userData, navigate]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);
    try {
      const updatedUser = await authService.updateUserProfile({
        name,
        avatarFile,
        mobile,
        dob,
      });
      if (updatedUser) {
        dispatch(authLogin(updatedUser));
        setAvatarFile(null);
        setMessage("Profile updated successfully!");
      }
    } catch (err) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    dispatch(authLogout());
    navigate("/login");
  };

  if (!userData) return null;

  return (
    <section className="min-h-screen flex items-center justify-center px-4 pt-28 pb-16">
      <div className="w-full max-w-xl bg-[#0f172a]/85 backdrop-blur-xl border border-white/15 rounded-3xl p-8 shadow-2xl">
        <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-white">My Profile</h2>
            <p className="text-xs text-gray-400 mt-0.5">{userData.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-bold uppercase tracking-wider transition-all"
          >
            Logout
          </button>
        </div>

        {message && (
          <div className="mb-4 p-3 rounded-xl bg-teal-500/15 border border-teal-500/40 text-teal-300 text-xs text-center">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-5">
          {/* Profile Photo (Editable Anytime) */}
          <div className="flex items-center gap-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Profile"
                className="w-20 h-20 rounded-full object-cover border-2 border-teal-400"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-teal-400/20 border-2 border-teal-400 flex items-center justify-center text-2xl font-bold text-teal-300">
                {name?.charAt(0)?.toUpperCase() || "U"}
              </div>
            )}

            <div>
              <label className="inline-block px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white cursor-pointer transition-all">
                Change Profile Photo
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <p className="text-[11px] text-gray-400 mt-1">
                JPG, PNG or WEBP (Editable anytime)
              </p>
            </div>
          </div>

          {/* Name (Editable Anytime) */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Full Name{" "}
              <span className="text-teal-400">(Editable Anytime)</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white text-sm focus:outline-none focus:border-teal-400"
            />
          </div>
          {/* Mobile Number (1-Time Change Allowed -> Then Permanently Locked) */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-gray-300">
                Mobile Number
              </label>
              <span
                className={`text-[11px] font-semibold ${
                  userData.mobileLocked ? "text-amber-400" : "text-teal-400"
                }`}
              >
                {userData.mobileLocked
                  ? "🔒 Locked (1-time change already used)"
                  : "⚠️ Can be changed only ONCE — locks permanently after saving"}
              </span>
            </div>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              disabled={userData.mobileLocked}
              placeholder="+919876543210"
              className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none ${
                userData.mobileLocked
                  ? "bg-white/[0.02] border-white/10 text-gray-400 cursor-not-allowed"
                  : "bg-white/5 border-white/15 text-white focus:border-teal-400"
              }`}
            />
          </div>
          {/* Date of Birth (One-Time Entry -> Permanently Locked) */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-gray-300">
                Date of Birth
              </label>
              <span
                className={`text-[11px] font-semibold ${
                  userData.dobLocked ? "text-amber-400" : "text-teal-400"
                }`}
              >
                {userData.dobLocked
                  ? "🔒 Locked (Cannot be changed)"
                  : "⚠️ Set once — locks permanently after saving"}
              </span>
            </div>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              disabled={userData.dobLocked}
              className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none ${
                userData.dobLocked
                  ? "bg-white/[0.02] border-white/10 text-gray-400 cursor-not-allowed"
                  : "bg-white/5 border-white/15 text-white focus:border-teal-400"
              }`}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#0b1320] font-bold text-sm uppercase tracking-wider transition-all disabled:opacity-50"
          >
            {loading ? "Saving Changes..." : "Save Profile"}
          </button>
        </form>
      </div>
    </section>
  );
}
