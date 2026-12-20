import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchAnalyticsOverview = createAsyncThunk('analytics/fetchOverview', async (_, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/analytics/overview');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState: {
    overview: null,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAnalyticsOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAnalyticsOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload;
      })
      .addCase(fetchAnalyticsOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default analyticsSlice.reducer;
