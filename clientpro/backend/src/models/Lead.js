const mongoose = require('mongoose');

const PIPELINE_STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

const STAGE_PROBABILITY_MAP = {
  new: 15,
  contacted: 30,
  qualified: 50,
  proposal: 70,
  negotiation: 85,
  won: 100,
  lost: 0,
};

const STAGE_STATUS_MAP = {
  new: 'open',
  contacted: 'in_progress',
  qualified: 'in_progress',
  proposal: 'in_progress',
  negotiation: 'in_progress',
  won: 'won',
  lost: 'lost',
};

const leadSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Lead title is required'],
      trim: true,
      maxlength: [160, 'Lead title cannot exceed 160 characters'],
    },
    contactName: {
      type: String,
      required: [true, 'Contact name is required'],
      trim: true,
      maxlength: [120, 'Contact name cannot exceed 120 characters'],
    },
    email: {
      type: String,
      required: [true, 'Contact email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    value: {
      type: Number,
      min: [0, 'Deal value cannot be negative'],
      default: 0,
    },
    stage: {
      type: String,
      enum: PIPELINE_STAGES,
      default: 'new',
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'won', 'lost'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    source: {
      type: String,
      enum: ['website', 'referral', 'social', 'cold_call', 'email', 'event', 'other'],
      default: 'website',
    },
    probability: {
      type: Number,
      min: 0,
      max: 100,
      default: 15,
    },
    expectedCloseDate: {
      type: Date,
      default: null,
    },
    position: {
      type: Number,
      default: 0,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    lostReason: {
      type: String,
      trim: true,
      default: '',
    },
    closedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

leadSchema.index({ title: 'text', contactName: 'text', email: 'text', company: 'text' });

const Lead = mongoose.model('Lead', leadSchema);
Lead.PIPELINE_STAGES = PIPELINE_STAGES;
Lead.STAGE_PROBABILITY_MAP = STAGE_PROBABILITY_MAP;
Lead.STAGE_STATUS_MAP = STAGE_STATUS_MAP;

module.exports = Lead;
