import { useSelector, useDispatch } from "react-redux";
import { updateField, updateRisk, resetForm, saveComplaint } from "../store/complaintSlice";

// Fields are now editable. AI extraction populates them, but users can modify values before saving.

function Field({ label, value, type = "text", full = false, fieldName, onChange }) {
  const getPlaceholder = () => {
    switch (label) {
      case "Complaint Source":
        return "e.g., Email, Phone, Walk-in";
      case "Customer Name":
        return "Enter Customer Name";
      case "Product Name":
        return "e.g., Amoxicillin 500mg";
      case "Product Strength/Grade":
        return "e.g., 500mg, Grade A";
      case "Batch/Lot Number":
        return "e.g., AMX240501";
      case "Manufacturing Date":
        return "YYYY-MM-DD";
      case "Expiry Date":
        return "YYYY-MM-DD";
      case "Quantity Affected":
        return "e.g., 100 units";
      case "Complaint Type":
        return "e.g., Product Quality Defect";
      case "Complaint Date":
        return "YYYY-MM-DD";
      case "Detailed Complaint Description":
        return "Provide detailed description...";
      default:
        return "Enter value";
    }
  };

  return (
    <div className="field" style={full ? { gridColumn: "1 / -1" } : undefined}>
      <label>{label}</label>
      {type === "textarea" ? (
        <textarea
          rows={3}
          value={value || ""}
          onChange={onChange}
          placeholder={getPlaceholder()}
        />
      ) : (
        <input
          type="text"
          value={value || ""}
          onChange={onChange}
          placeholder={getPlaceholder()}
        />
      )}
    </div>
  );
}

export default function ComplaintForm() {
  const dispatch = useDispatch();
  const { complaintId, fields, risk, status, error } = useSelector((state) => state.complaint);

  const handleFieldChange = (fieldName) => (e) => {
    dispatch(updateField({ fieldName, value: e.target.value }));
  };

  const handleRiskChange = (fieldName) => (e) => {
    dispatch(updateRisk({ fieldName, value: e.target.value }));
  };

  const handleReset = () => {
    dispatch(resetForm());
  };

  const handleSaveComplaint = () => {
    if (!complaintId) {
      alert("No complaint loaded. Please upload or create a complaint first.");
      return;
    }
    dispatch(saveComplaint({ complaintId, fields, risk }));
  };

  return (
    <div className="panel">
      <span className="badge">Pending Triage</span>
      <h2>Log Customer Complaint</h2>
      <div className="subtitle">API &amp; FDF Quality Assurance Module</div>

      <div className="section-title">1. Origin &amp; Customer Details</div>
      <div className="field-row">
        <Field
          label="Complaint Source"
          value={fields.complaint_source}
          fieldName="complaint_source"
          onChange={handleFieldChange("complaint_source")}
        />
        <Field
          label="Customer Name"
          value={fields.customer_name}
          fieldName="customer_name"
          onChange={handleFieldChange("customer_name")}
        />
      </div>

      <div className="section-title">2. Product &amp; Batch Identification</div>
      <div className="field-row">
        <Field
          label="Product Name"
          value={fields.product_name}
          fieldName="product_name"
          onChange={handleFieldChange("product_name")}
        />
        <Field
          label="Product Strength/Grade"
          value={fields.product_strength}
          fieldName="product_strength"
          onChange={handleFieldChange("product_strength")}
        />
      </div>
      <div className="field-row">
        <Field
          label="Batch/Lot Number"
          value={fields.batch_number}
          fieldName="batch_number"
          onChange={handleFieldChange("batch_number")}
        />
        <Field
          label="Manufacturing Date"
          value={fields.manufacturing_date}
          fieldName="manufacturing_date"
          onChange={handleFieldChange("manufacturing_date")}
        />
      </div>
      <div className="field-row">
        <Field
          label="Expiry Date"
          value={fields.expiry_date}
          fieldName="expiry_date"
          onChange={handleFieldChange("expiry_date")}
        />
        <Field
          label="Quantity Affected"
          value={fields.quantity_affected}
          fieldName="quantity_affected"
          onChange={handleFieldChange("quantity_affected")}
        />
      </div>

      <div className="section-title">3. Complaint Details</div>
      <div className="field-row">
        <Field
          label="Complaint Type"
          value={fields.complaint_type}
          fieldName="complaint_type"
          onChange={handleFieldChange("complaint_type")}
        />
        <Field
          label="Complaint Date"
          value={fields.complaint_date}
          fieldName="complaint_date"
          onChange={handleFieldChange("complaint_date")}
        />
      </div>
      <div className="field-row">
        <Field
          label="Detailed Complaint Description"
          value={fields.description}
          fieldName="description"
          type="textarea"
          full
          onChange={handleFieldChange("description")}
        />
      </div>

      <div className="section-title">4. Initial Assessment &amp; Priority</div>
      <div className="field-row">
        <div className="field">
          <label>Initial Severity</label>
          <input
            type="text"
            value={risk.severity || ""}
            onChange={handleRiskChange("severity")}
            placeholder="e.g., Minor, Major, Critical"
          />
        </div>
        <div className="field">
          <label>Priority</label>
          <input
            type="text"
            value={risk.priority || ""}
            onChange={handleRiskChange("priority")}
            placeholder="e.g., Low, Medium, High, Urgent"
          />
        </div>
      </div>
      <div className="field-row">
        <div className="field" style={{ gridColumn: "1 / -1" }}>
          <label>Recommended Action</label>
          <input
            type="text"
            value={risk.recommended_action || ""}
            onChange={handleRiskChange("recommended_action")}
            placeholder="Provide recommended action (e.g., Route to Quality Assurance)"
          />
        </div>
      </div>
      <div className="field-row">
        <div className="field" style={{ gridColumn: "1 / -1" }}>
          <label>Risk Reasoning</label>
          <textarea
            rows={2}
            value={risk.risk_reasoning || ""}
            onChange={handleRiskChange("risk_reasoning")}
            placeholder="Explain the risk assessment reasoning..."
          />
        </div>
      </div>

      <div style={{ display: "flex", gap: "12px", justifyContent: "space-between", marginTop: "20px" }}>
        <button
          onClick={handleReset}
          style={{
            padding: "10px 16px",
            background: "transparent",
            color: "#374151",
            border: "1px solid #d1d5db",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: 500,
            fontSize: "14px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            transition: "all 0.2s",
          }}
          onMouseOver={(e) => {
            e.target.style.background = "#f3f4f6";
            e.target.style.borderColor = "#9ca3af";
          }}
          onMouseOut={(e) => {
            e.target.style.background = "transparent";
            e.target.style.borderColor = "#d1d5db";
          }}
        >
          ↺ Reset Form
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {status === "loading" && <span style={{ fontSize: "12px", color: "#666" }}>⏳ Saving...</span>}
          {status === "succeeded" && <span style={{ fontSize: "12px", color: "#059669" }}>✓ Saved</span>}
          {error && <span style={{ fontSize: "12px", color: "#dc2626" }}>✗ Error: {error}</span>}
          <button
            onClick={handleSaveComplaint}
            className="save-btn"
            disabled={status === "loading" || !complaintId}
            style={{
              opacity: status === "loading" || !complaintId ? 0.6 : 1,
              cursor: status === "loading" || !complaintId ? "not-allowed" : "pointer",
            }}
          >
            💾 Save Complaint
          </button>
        </div>
      </div>
      <div style={{ clear: "both" }} />
    </div>
  );
}
