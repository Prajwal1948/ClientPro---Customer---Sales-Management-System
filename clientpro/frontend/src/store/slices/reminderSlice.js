import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchReminders = createAsyncThunk('reminders/fetchList', async (params = {}, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/reminders', { params });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createReminder = createAsyncThunk('reminders/create', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.post('/reminders', payload);
    return res.data.data.reminder;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateReminder = createAsyncThunk('reminders/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    const res = await axiosClient.put(`/reminders/${id}`, payload);
    return res.data.data.reminder;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const toggleCompleteReminder = createAsyncThunk('reminders/toggleComplete', async (id, { rejectWithValue }) => {
  try {
    const res = await axiosClient.patch(`/reminders/${id}/complete`);
    return res.data.data.reminder;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const deleteReminder = createAsyncThunk('reminders/delete', async (id, { rejectWithValue }) => {
  try {
    await axiosClient.delete(`/reminders/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const reminderSlice = createSlice({
  name: 'reminders',
  initialState: {
    items: [],
    summary: { overdueCount: 0, pendingCount: 0 },
    pagination: { page: 1, limit: 15, total: 0, totalPages: 1 },
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchReminders.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchReminders.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.reminders;
        state.summary = action.payload.summary || { overdueCount: 0, pendingCount: 0 };
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchReminders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createReminder.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.summary.pendingCount += 1;
      })
      .addCase(updateReminder.fulfilled, (state, action) => {
        const idx = state.items.findIndex((r) => r._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(toggleCompleteReminder.fulfilled, (state, action) => {
        const idx = state.items.findIndex((r) => r._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteReminder.fulfilled, (state, action) => {
        state.items = state.items.filter((r) => r._id !== action.payload);
      });
  },
});

export default reminderSlice.reducer;
