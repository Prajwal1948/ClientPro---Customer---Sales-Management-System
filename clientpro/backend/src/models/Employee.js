const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    employeeCode: {
      type: String,
      required: [true, 'Employee code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Employee name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    designation: {
      type: String,
      trim: true,
      default: 'Sales Executive',
    },
    department: {
      type: String,
      enum: ['Sales', 'Marketing', 'Customer Success', 'Operations', 'Management'],
      default: 'Sales',
    },
    role: {
      type: String,
      enum: ['admin', 'manager', 'sales_executive', 'support'],
      default: 'sales_executive',
    },
    territory: {
      type: String,
      trim: true,
      default: 'North America',
    },
    monthlyTarget: {
      type: Number,
      min: [0, 'Monthly target cannot be negative'],
      default: 50000,
    },
    status: {
      type: String,
      enum: ['active', 'on_leave', 'inactive'],
      default: 'active',
    },
    hireDate: {
      type: Date,
      default: Date.now,
    },
    avatarColor: {
      type: String,
      default: '#4f46e5',
    },
  },
  {
    timestamps: true,
  }
);

employeeSchema.index({ name: 'text', email: 'text', employeeCode: 'text', territory: 'text' });

module.exports = mongoose.model('Employee', employeeSchema);
