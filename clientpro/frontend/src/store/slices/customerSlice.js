import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchCustomers = createAsyncThunk('customers/fetchList', async (params = {}, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/customers', { params });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const fetchCustomerDetail = createAsyncThunk('customers/fetchDetail', async (id, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get(`/customers/${id}`);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createCustomer = createAsyncThunk('customers/create', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.post('/customers', payload);
    return res.data.data.customer;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateCustomer = createAsyncThunk('customers/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    const res = await axiosClient.put(`/customers/${id}`, payload);
    return res.data.data.customer;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const deleteCustomer = createAsyncThunk('customers/delete', async (id, { rejectWithValue }) => {
  try {
    await axiosClient.delete(`/customers/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const customerSlice = createSlice({
  name: 'customers',
  initialState: {
    items: [],
    industries: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    detail: null,
    loading: false,
    detailLoading: false,
    error: null,
  },
  reducers: {
    clearCustomerDetail(state) {
      state.detail = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.customers;
        state.industries = action.payload.industries || [];
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCustomerDetail.pending, (state) => {
        state.detailLoading = true;
        state.error = null;
      })
      .addCase(fetchCustomerDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detail = action.payload;
      })
      .addCase(fetchCustomerDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload;
      })
      .addCase(createCustomer.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.pagination.total += 1;
      })
      .addCase(updateCustomer.fulfilled, (state, action) => {
        const idx = state.items.findIndex((c) => c._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
        if (state.detail?.customer?._id === action.payload._id) {
          state.detail.customer = action.payload;
        }
      })
      .addCase(deleteCustomer.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c._id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
      });
  },
});

export const { clearCustomerDetail } = customerSlice.actions;
export default customerSlice.reducer;
