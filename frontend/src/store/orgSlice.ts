import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { OrganizationSummary } from "../types/api";

const ACTIVE_ORG_STORAGE_KEY = "relay_active_org_id";

interface OrgState {
  orgs: OrganizationSummary[];
  activeOrgId: string | null;
}

const initialState: OrgState = {
  orgs: [],
  activeOrgId:
    typeof window !== "undefined"
      ? window.localStorage.getItem(ACTIVE_ORG_STORAGE_KEY)
      : null,
};

const orgSlice = createSlice({
  name: "org",
  initialState,
  reducers: {
    setOrgs(state, action: PayloadAction<OrganizationSummary[]>) {
      state.orgs = action.payload;
      const savedStillValid = action.payload.some(
        (org) => org.id === state.activeOrgId,
      );
      if (!savedStillValid) {
        const nextId = action.payload[0]?.id ?? null;
        state.activeOrgId = nextId;
        if (nextId) {
          window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, nextId);
        } else {
          window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
        }
      }
    },
    addOrg(state, action: PayloadAction<OrganizationSummary>) {
      state.orgs.push(action.payload);
      state.activeOrgId = action.payload.id;
      window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, action.payload.id);
    },
    setActiveOrgId(state, action: PayloadAction<string>) {
      state.activeOrgId = action.payload;
      window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, action.payload);
    },
    clearOrgs(state) {
      state.orgs = [];
      state.activeOrgId = null;
      window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
    },
  },
});

export const { setOrgs, addOrg, setActiveOrgId, clearOrgs } = orgSlice.actions;
export default orgSlice.reducer;
