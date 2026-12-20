import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchEmployees = createAsyncThunk('employees/fetchList', async (params = {}, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/employees', { params });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const fetchSalesExecutives = createAsyncThunk('employees/fetchExecutives', async (_, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/employees/sales-executives');
    return res.data.data.executives;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createEmployee = createAsyncThunk('employees/create', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.post('/employees', payload);
    return res.data.data.employee;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateEmployee = createAsyncThunk('employees/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    const res = await axiosClient.put(`/employees/${id}`, payload);
    return res.data.data.employee;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const deleteEmployee = createAsyncThunk('employees/delete', async (id, { rejectWithValue }) => {
  try {
    await axiosClient.delete(`/employees/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const employeeSlice = createSlice({
  name: 'employees',
  initialState: {
    items: [],
    salesExecutives: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEmployees.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.employees;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchSalesExecutives.fulfilled, (state, action) => {
        state.salesExecutives = action.payload;
      })
      .addCase(createEmployee.fulfilled, (state, action) => {
        state.items.unshift({ ...action.payload, stats: { totalLeads: 0, wonLeads: 0, wonRevenue: 0, activePipeline: 0 } });
        state.pagination.total += 1;
      })
      .addCase(updateEmployee.fulfilled, (state, action) => {
        const idx = state.items.findIndex((e) => e._id === action.payload._id);
        if (idx !== -1) {
          state.items[idx] = { ...state.items[idx], ...action.payload };
        }
      })
      .addCase(deleteEmployee.fulfilled, (state, action) => {
        state.items = state.items.filter((e) => e._id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
      });
  },
});

export default employeeSlice.reducer;
