import { configureStore, createSlice } from '@reduxjs/toolkit';
const auth = createSlice({ name: 'auth', initialState: { user: null, ready: false }, reducers: { session: (s, a) => { s.user = a.payload; s.ready = true; } } });
const runs = createSlice({ name: 'runs', initialState: { current: null }, reducers: { setRun: (s, a) => { s.current = a.payload; }, append: (s, a) => { if (!s.current || s.current._id !== a.payload.runId)
            return; const e = a.payload.event; s.current.events ??= []; if (!s.current.events.some(x => x.id === e.id))
            s.current.events.push(e); }, snapshot: (s, a) => { if (s.current?._id === a.payload.runId)
            Object.assign(s.current, a.payload.data, { active: false }); } } });
export const { session } = auth.actions;
export const { setRun, append, snapshot } = runs.actions;
export const store = configureStore({ reducer: { auth: auth.reducer, runs: runs.reducer } });
