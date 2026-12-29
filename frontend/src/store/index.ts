import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import orgReducer from "./orgSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    org: orgReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
