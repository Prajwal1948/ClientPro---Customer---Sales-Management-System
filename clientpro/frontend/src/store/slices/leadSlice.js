import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchLeads = createAsyncThunk('leads/fetchList', async (params = {}, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/leads', { params });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const fetchPipelineBoard = createAsyncThunk('leads/fetchPipeline', async (params = {}, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get('/leads/pipeline', { params });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const fetchLeadDetail = createAsyncThunk('leads/fetchDetail', async (id, { rejectWithValue }) => {
  try {
    const res = await axiosClient.get(`/leads/${id}`);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createLead = createAsyncThunk('leads/create', async (payload, { rejectWithValue }) => {
  try {
    const res = await axiosClient.post('/leads', payload);
    return res.data.data.lead;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateLead = createAsyncThunk('leads/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    const res = await axiosClient.put(`/leads/${id}`, payload);
    return res.data.data.lead;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateLeadStage = createAsyncThunk(
  'leads/updateStage',
  async ({ id, stage, position, lostReason }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.patch(`/leads/${id}/stage`, { stage, position, lostReason });
      return res.data.data.lead;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateLeadStatus = createAsyncThunk(
  'leads/updateStatus',
  async ({ id, status, lostReason }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.patch(`/leads/${id}/status`, { status, lostReason });
      return res.data.data.lead;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const assignLead = createAsyncThunk(
  'leads/assign',
  async ({ id, assignedTo }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.patch(`/leads/${id}/assign`, { assignedTo });
      return res.data.data.lead;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteLead = createAsyncThunk('leads/delete', async (id, { rejectWithValue }) => {
  try {
    await axiosClient.delete(`/leads/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const recomputeStageMetrics = (col) => {
  col.count = col.leads.length;
  col.totalValue = col.leads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
};

const leadSlice = createSlice({
  name: 'leads',
  initialState: {
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    pipelineStages: [],
    detail: null,
    loading: false,
    pipelineLoading: false,
    detailLoading: false,
    error: null,
  },
  reducers: {
    optimisticMovePipelineLead(state, action) {
      const { leadId, fromStage, toStage } = action.payload;
      if (fromStage === toStage) return;

      const sourceCol = state.pipelineStages.find((s) => s.stage === fromStage);
      const targetCol = state.pipelineStages.find((s) => s.stage === toStage);
      if (!sourceCol || !targetCol) return;

      const leadIdx = sourceCol.leads.findIndex((l) => l._id === leadId);
      if (leadIdx === -1) return;

      const [movedLead] = sourceCol.leads.splice(leadIdx, 1);
      movedLead.stage = toStage;
      targetCol.leads.unshift(movedLead);

      recomputeStageMetrics(sourceCol);
      recomputeStageMetrics(targetCol);
    },
    clearLeadDetail(state) {
      state.detail = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeads.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLeads.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.leads;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchLeads.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchPipelineBoard.pending, (state) => {
        state.pipelineLoading = true;
        state.error = null;
      })
      .addCase(fetchPipelineBoard.fulfilled, (state, action) => {
        state.pipelineLoading = false;
        state.pipelineStages = action.payload.stages;
      })
      .addCase(fetchPipelineBoard.rejected, (state, action) => {
        state.pipelineLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchLeadDetail.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchLeadDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detail = action.payload;
      })
      .addCase(fetchLeadDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload;
      })
      .addCase(createLead.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.pagination.total += 1;
        const col = state.pipelineStages.find((s) => s.stage === action.payload.stage);
        if (col) {
          col.leads.unshift(action.payload);
          recomputeStageMetrics(col);
        }
      })
      .addCase(updateLead.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.items.findIndex((l) => l._id === updated._id);
        if (idx !== -1) state.items[idx] = updated;
        if (state.detail?.lead?._id === updated._id) state.detail.lead = updated;
      })
      .addCase(updateLeadStage.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.items.findIndex((l) => l._id === updated._id);
        if (idx !== -1) state.items[idx] = updated;
        if (state.detail?.lead?._id === updated._id) state.detail.lead = updated;

        state.pipelineStages.forEach((col) => {
          const i = col.leads.findIndex((l) => l._id === updated._id);
          if (i !== -1 && col.stage !== updated.stage) {
            col.leads.splice(i, 1);
          } else if (i !== -1 && col.stage === updated.stage) {
            col.leads[i] = updated;
          }
          recomputeStageMetrics(col);
        });

        const targetCol = state.pipelineStages.find((s) => s.stage === updated.stage);
        if (targetCol && !targetCol.leads.some((l) => l._id === updated._id)) {
          targetCol.leads.unshift(updated);
          recomputeStageMetrics(targetCol);
        }
      })
      .addCase(updateLeadStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.items.findIndex((l) => l._id === updated._id);
        if (idx !== -1) state.items[idx] = updated;
        if (state.detail?.lead?._id === updated._id) state.detail.lead = updated;
      })
      .addCase(assignLead.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.items.findIndex((l) => l._id === updated._id);
        if (idx !== -1) state.items[idx] = updated;
        if (state.detail?.lead?._id === updated._id) state.detail.lead = updated;
      })
      .addCase(deleteLead.fulfilled, (state, action) => {
        state.items = state.items.filter((l) => l._id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
        state.pipelineStages.forEach((col) => {
          col.leads = col.leads.filter((l) => l._id !== action.payload);
          recomputeStageMetrics(col);
        });
      });
  },
});

export const { optimisticMovePipelineLead, clearLeadDetail } = leadSlice.actions;
export default leadSlice.reducer;
