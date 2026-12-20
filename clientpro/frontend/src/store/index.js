import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import customerReducer from './slices/customerSlice';
import leadReducer from './slices/leadSlice';
import employeeReducer from './slices/employeeSlice';
import activityReducer from './slices/activitySlice';
import reminderReducer from './slices/reminderSlice';
import analyticsReducer from './slices/analyticsSlice';
import uiReducer from './slices/uiSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    customers: customerReducer,
    leads: leadReducer,
    employees: employeeReducer,
    activities: activityReducer,
    reminders: reminderReducer,
    analytics: analyticsReducer,
    ui: uiReducer,
  },
});

export default store;
