import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  complaintId: null,
  fields: {
    complaint_source: null,
    customer_name: null,
    product_name: null,
    product_strength: null,
    batch_number: null,
    manufacturing_date: null,
    expiry_date: null,
    quantity_affected: null,
    complaint_type: null,
    complaint_date: null,
    description: null,
  },
  risk: {
    severity: null,
    priority: null,
    recommended_action: null,
    risk_reasoning: null,
  },
  chatLog: [],
  status: "idle", // idle | loading | succeeded | failed
  error: null,
};

// --- Thunks: every one of these is the ONLY way the form is ever updated ---

export const logComplaint = createAsyncThunk(
  "complaint/log",
  async (prompt) => {
    const { data } = await axios.post("/api/complaint/log", { prompt });
    return data;
  }
);

export const editComplaint = createAsyncThunk(
  "complaint/edit",
  async ({ complaintId, prompt }) => {
    const { data } = await axios.post("/api/complaint/edit", {
      complaint_id: complaintId,
      prompt,
    });
    return data;
  }
);

export const extractFromDocument = createAsyncThunk(
  "complaint/extract",
  async (file) => {
    const form = new FormData();
    form.append("file", file);
    const { data } = await axios.post("/api/complaint/extract", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  }
);

export const saveComplaint = createAsyncThunk(
  "complaint/save",
  async ({ complaintId, fields, risk }) => {
    const { data } = await axios.put(`/api/complaint/${complaintId}`, {
      fields,
      risk,
    });
    return data;
  }
);

const complaintSlice = createSlice({
  name: "complaint",
  initialState,
  reducers: {
    resetForm: () => initialState,
    pushUserMessage: (state, action) => {
      state.chatLog.push({ role: "user", text: action.payload });
    },
    updateField: (state, action) => {
      const { fieldName, value } = action.payload;
      state.fields[fieldName] = value;
    },
    updateRisk: (state, action) => {
      const { fieldName, value } = action.payload;
      state.risk[fieldName] = value;
    },
  },
  extraReducers: (builder) => {
    const pending = (state) => {
      state.status = "loading";
      state.error = null;
    };
    const rejected = (state, action) => {
      state.status = "failed";
      state.error = action.error.message;
    };
    const fulfilled = (state, action) => {
      state.status = "succeeded";
      state.complaintId = action.payload.complaint_id;
      state.fields = { ...state.fields, ...action.payload.fields };
      state.risk = action.payload.risk;
      state.chatLog.push({ role: "assistant", text: action.payload.assistant_message });
    };

    builder
      .addCase(logComplaint.pending, pending)
      .addCase(logComplaint.fulfilled, fulfilled)
      .addCase(logComplaint.rejected, rejected)
      .addCase(editComplaint.pending, pending)
      .addCase(editComplaint.fulfilled, fulfilled)
      .addCase(editComplaint.rejected, rejected)
      .addCase(extractFromDocument.pending, pending)
      .addCase(extractFromDocument.fulfilled, fulfilled)
      .addCase(extractFromDocument.rejected, rejected)
      .addCase(saveComplaint.pending, pending)
      .addCase(saveComplaint.fulfilled, fulfilled)
      .addCase(saveComplaint.rejected, rejected);
  },
});

export const { resetForm, pushUserMessage, updateField, updateRisk } = complaintSlice.actions;
export default complaintSlice.reducer;
