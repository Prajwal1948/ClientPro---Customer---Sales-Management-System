import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Search, GripVertical, Eye, DollarSign } from 'lucide-react';
import {
  fetchPipelineBoard,
  updateLeadStage,
  optimisticMovePipelineLead,
  createLead,
} from '../store/slices/leadSlice';
import { fetchSalesExecutives } from '../store/slices/employeeSlice';
import { addToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate, PIPELINE_STAGE_META } from '../utils/formatters';
import Badge from '../components/common/Badge';
import LeadFormModal from '../components/leads/LeadFormModal';

export default function PipelinePage() {
  const dispatch = useDispatch();
  const { pipelineStages, pipelineLoading } = useSelector((state) => state.leads);
  const executives = useSelector((state) => state.employees.salesExecutives);

  const [search, setSearch] = useState('');
  const [assignedTo, setAssignedTo] = useState('all');
  const [priority, setPriority] = useState('all');

  const [draggedLead, setDraggedLead] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [defaultStage, setDefaultStage] = useState('new');
  const [submitting, setSubmitting] = useState(false);

  const loadBoard = () => {
    dispatch(fetchPipelineBoard({ search, assignedTo, priority }));
  };

  useEffect(() => {
    loadBoard();
  }, [search, assignedTo, priority]);

  useEffect(() => {
    dispatch(fetchSalesExecutives());
  }, [dispatch]);

  const handleDragStart = (e, lead, fromStage) => {
    setDraggedLead({ id: lead._id, fromStage });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ id: lead._id, fromStage }));
  };

  const handleDragOver = (e, stageKey) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stageKey) {
      setDragOverStage(stageKey);
    }
  };

  const handleDrop = async (e, toStage) => {
    e.preventDefault();
    setDragOverStage(null);

    let payload = draggedLead;
    if (!payload) {
      try {
        payload = JSON.parse(e.dataTransfer.getData('text/plain'));
      } catch {
        return;
      }
    }
    setDraggedLead(null);

    if (!payload || payload.fromStage === toStage) return;

    dispatch(
      optimisticMovePipelineLead({
        leadId: payload.id,
        fromStage: payload.fromStage,
        toStage,
      })
    );

    const res = await dispatch(updateLeadStage({ id: payload.id, stage: toStage, position: 0 }));
    if (updateLeadStage.fulfilled.match(res)) {
      dispatch(
        addToast({
          type: 'success',
          message: `Moved deal to ${PIPELINE_STAGE_META[toStage]?.label || toStage}`,
        })
      );
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Failed to move deal' }));
      loadBoard();
    }
  };

  const handleQuickStageMove = async (lead, toStage) => {
    if (lead.stage === toStage) return;
    dispatch(
      optimisticMovePipelineLead({
        leadId: lead._id,
        fromStage: lead.stage,
        toStage,
      })
    );
    const res = await dispatch(updateLeadStage({ id: lead._id, stage: toStage, position: 0 }));
    if (updateLeadStage.fulfilled.match(res)) {
      dispatch(
        addToast({
          type: 'success',
          message: `Moved deal to ${PIPELINE_STAGE_META[toStage]?.label || toStage}`,
        })
      );
    } else {
      loadBoard();
    }
  };

  const handleCreateLead = async (payload) => {
    setSubmitting(true);
    try {
      const res = await dispatch(createLead(payload));
      if (createLead.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Deal added to pipeline' }));
        setModalOpen(false);
        loadBoard();
      } else {
        dispatch(addToast({ type: 'error', message: res.payload || 'Failed to create deal' }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const totalPipelineValue = pipelineStages
    .filter((s) => s.stage !== 'won' && s.stage !== 'lost')
    .reduce((sum, s) => sum + (s.totalValue || 0), 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sales Pipeline</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Drag and drop deals between stages. Active pipeline:{' '}
            <span className="font-semibold text-slate-900">{formatCurrency(totalPipelineValue)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDefaultStage('new');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          New Deal
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter deals or companies..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={assignedTo}
          onChange={(e) => setAssignedTo(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Sales Executives</option>
          {executives.map((exec) => (
            <option key={exec._id} value={exec._id}>
              {exec.name}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* Kanban Board */}
      {pipelineLoading && pipelineStages.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-96 bg-slate-200 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 items-start">
          {pipelineStages.map((col) => {
            const meta = PIPELINE_STAGE_META[col.stage] || {
              label: col.stage,
              dot: 'bg-slate-400',
            };
            const isOver = dragOverStage === col.stage;

            return (
              <div
                key={col.stage}
                onDragOver={(e) => handleDragOver(e, col.stage)}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => handleDrop(e, col.stage)}
                className={`w-80 shrink-0 rounded-2xl border transition-colors flex flex-col max-h-[calc(100vh-260px)] ${
                  isOver
                    ? 'bg-brand-50/70 border-brand-400 ring-2 ring-brand-300'
                    : 'bg-slate-100/80 border-slate-200'
                }`}
              >
                {/* Column Header */}
                <div className="p-3.5 border-b border-slate-200/80 flex items-center justify-between bg-white/70 rounded-t-2xl">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                      <h3 className="text-sm font-bold text-slate-900">{meta.label}</h3>
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">
                        {col.count}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      {formatCurrency(col.totalValue).replace('$', '')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDefaultStage(col.stage);
                      setModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                    title={`Add deal in ${meta.label}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Cards List */}
                <div className="p-3 space-y-3 overflow-y-auto flex-1 min-h-[140px]">
                  {col.leads.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">
                      Drop deal here
                    </div>
                  ) : (
                    col.leads.map((lead) => (
                      <div
                        key={lead._id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, lead, col.stage)}
                        onDragEnd={() => {
                          setDraggedLead(null);
                          setDragOverStage(null);
                        }}
                        className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm hover:shadow-md hover:border-brand-300 transition-all cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <GripVertical className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
                            <Link
                              to={`/leads/${lead._id}`}
                              className="text-sm font-semibold text-slate-900 hover:text-brand-600 line-clamp-2"
                            >
                              {lead.title}
                            </Link>
                          </div>
                          <Link
                            to={`/leads/${lead._id}`}
                            className="p-1 text-slate-400 hover:text-brand-600 shrink-0"
                            title="Open deal"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                        </div>

                        <p className="text-xs text-slate-500 mt-1 pl-5">
                          {lead.company} &bull; {lead.contactName}
                        </p>

                        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100">
                          <span className="text-sm font-bold text-slate-900">
                            {formatCurrency(lead.value)}
                          </span>
                          <Badge status={lead.priority}>{lead.priority}</Badge>
                        </div>

                        <div className="flex items-center justify-between mt-2.5 text-xs text-slate-500">
                          <span className="truncate max-w-[140px]">
                            {lead.assignedTo?.name || 'Unassigned'}
                          </span>
                          <span>{formatDate(lead.expectedCloseDate)}</span>
                        </div>

                        {/* Quick accessible stage switcher */}
                        <div className="mt-2.5">
                          <select
                            value={lead.stage}
                            onChange={(e) => handleQuickStageMove(lead, e.target.value)}
                            aria-label="Move stage"
                            className="w-full text-[11px] font-medium px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-600"
                          >
                            {Object.entries(PIPELINE_STAGE_META).map(([k, m]) => (
                              <option key={k} value={k}>
                                Stage: {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LeadFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateLead}
        executives={executives}
        defaultStage={defaultStage}
        submitting={submitting}
      />
    </div>
  );
}
