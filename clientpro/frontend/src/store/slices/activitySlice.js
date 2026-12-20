import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchActivities = createAsyncThunk('activities/fetchList', async (params = {}, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/activities', { params });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createActivity = createAsyncThunk('activities/create', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.post('/activities', payload);
    return res.data.data.activity;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const deleteActivity = createAsyncThunk('activities/delete', async (id, { rejectWithValue }) => {
  try {
    await axiosClient.delete(`/activities/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const activitySlice = createSlice({
  name: 'activities',
  initialState: {
    items: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchActivities.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchActivities.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.activities;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchActivities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createActivity.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(deleteActivity.fulfilled, (state, action) => {
        state.items = state.items.filter((a) => a._id !== action.payload);
      });
  },
});

export default activitySlice.reducer;
