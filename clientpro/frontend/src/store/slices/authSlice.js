import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

const savedToken = localStorage.getItem('clientpro_token');
const savedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem('clientpro_user') || 'null');
  } catch {
    return null;
  }
})();

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await axiosClient.post('/auth/login', credentials);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const registerUser = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.post('/auth/register', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const fetchCurrentUser = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/auth/me');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateProfile = createAsyncThunk('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.put('/auth/profile', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const changePassword = createAsyncThunk('auth/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.put('/auth/password', payload);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: savedToken,
    user: savedUser,
    employee: null,
    loading: false,
    initializing: Boolean(savedToken),
    error: null,
  },
  reducers: {
    logout(state) {
      state.token = null;
      state.user = null;
      state.employee = null;
      state.error = null;
      localStorage.removeItem('clientpro_token');
      localStorage.removeItem('clientpro_user');
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.employee = action.payload.employee || null;
        localStorage.setItem('clientpro_token', action.payload.token);
        localStorage.setItem('clientpro_user', JSON.stringify(action.payload.user));
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.employee = action.payload.employee || null;
        localStorage.setItem('clientpro_token', action.payload.token);
        localStorage.setItem('clientpro_user', JSON.stringify(action.payload.user));
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.initializing = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.initializing = false;
        state.user = action.payload.user;
        state.employee = action.payload.employee || null;
        localStorage.setItem('clientpro_user', JSON.stringify(action.payload.user));
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.initializing = false;
        state.token = null;
        state.user = null;
        state.employee = null;
        localStorage.removeItem('clientpro_token');
        localStorage.removeItem('clientpro_user');
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.employee = action.payload.employee || null;
        localStorage.setItem('clientpro_user', JSON.stringify(action.payload.user));
      });
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
