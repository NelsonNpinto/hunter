import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { rolesApi } from '../api';

export interface Assignment {
  hunter_id: string;
  name: string | null;
  manager_id: string | null;
  email: string | null;
  phone: string | null;
  region: string | null;
  status: string | null;
}

interface AssignmentsState {
  items: Assignment[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: AssignmentsState = { items: [], status: 'idle' };

export const fetchAssignments = createAsyncThunk('assignments/fetch', async (managerId?: string) => {
  const res = managerId
    ? await rolesApi.getSalesManAssignments(managerId)
    : await rolesApi.getAssignments();
  return res.data as Assignment[];
});

const assignmentsSlice = createSlice({
  name: 'assignments',
  initialState,
  reducers: {
    invalidate: state => { state.status = 'idle'; },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchAssignments.pending, state => { state.status = 'loading'; })
      .addCase(fetchAssignments.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchAssignments.rejected, state => { state.status = 'failed'; });
  },
});

export const { invalidate: invalidateAssignments } = assignmentsSlice.actions;
export default assignmentsSlice.reducer;
