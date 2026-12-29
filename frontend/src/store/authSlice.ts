import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { UserProfile } from "../types/api";

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  isBootstrapping: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isBootstrapping: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ user: UserProfile; accessToken: string }>,
    ) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
    },
    setUser(state, action: PayloadAction<UserProfile>) {
      state.user = action.payload;
    },
    clearAuth(state) {
      state.user = null;
      state.accessToken = null;
    },
    setBootstrapping(state, action: PayloadAction<boolean>) {
      state.isBootstrapping = action.payload;
    },
  },
});

export const {
  setCredentials,
  setAccessToken,
  setUser,
  clearAuth,
  setBootstrapping,
} = authSlice.actions;

export default authSlice.reducer;
