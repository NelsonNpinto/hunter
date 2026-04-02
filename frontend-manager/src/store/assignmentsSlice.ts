import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { rolesApi } from '../api';

export interface Assignment {
  id: string;
  salesman_id: string;
  customer_id: string;
}

interface AssignmentsState {
  items: Assignment[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: AssignmentsState = { items: [], status: 'idle' };

export const fetchAssignments = createAsyncThunk('assignments/fetch', async () => {
  const res = await rolesApi.getAssignments();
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
