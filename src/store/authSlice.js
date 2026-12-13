// src/store/authSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  status: false,
  userData: null,
  isGuest: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login: (state, action) => {
      state.status = true;
      state.userData = action.payload;
      state.isGuest = false;
    },
    logout: (state) => {
      state.status = false;
      state.userData = null;
      state.isGuest = false;
    },
    skipAuth: (state) => {
      state.status = false;
      state.userData = null;
      state.isGuest = true;
    },
  },
});

export const { login, logout, skipAuth } = authSlice.actions;
export default authSlice.reducer;
