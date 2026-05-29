import React, { useState, useEffect, useCallback } from 'react';
import { patientApi } from './api';
import './App.css';

// ─── Utility ────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function calcAge(dob) {
  if (!dob) return '';
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  ) age--;
  return age;
}

function riskTag(remarks) {
  if (!remarks) return null;
  const r = remarks.toLowerCase();
  if (r.includes('diabetes') || r.includes('diabetic') || r.includes('high') || r.includes('elevated'))
    return { label: 'Elevated Risk', cls: 'tag-danger' };
  if (r.includes('pre-diabet') || r.includes('borderline') || r.includes('anaemia') || r.includes('anemia'))
    return { label: 'Moderate Risk', cls: 'tag-warning' };
  if (r.includes('normal') || r.includes('within'))
    return { label: 'Normal', cls: 'tag-ok' };
  return { label: 'See Remarks', cls: 'tag-info' };
}

// ─── Empty form state ────────────────────────────────────────────────────────

const emptyForm = {
  full_name: '', date_of_birth: '', email: '',
  glucose: '', haemoglobin: '', cholesterol: '',
};

// ─── PatientForm ─────────────────────────────────────────────────────────────

function PatientForm({ initial, onSave, onCancel, loading }) {
  const [form, setForm] = useState(initial || emptyForm);
  const [errors, setErrors] = useState({});

  useEffect(() => { setForm(initial || emptyForm); setErrors({}); }, [initial]);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));
  const validate = () => {
    const errors = {};
  
    if (!form.full_name.trim()) {
      errors.full_name = "Full name is required";
    }
  
    if (!form.email.trim()) {
      errors.email = "Email is required";
    } else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(form.email)
    ) {
      errors.email = "Invalid email format";
    }
  
    if (!form.date_of_birth) {
      errors.date_of_birth = "Date of birth is required";
    } else if (new Date(form.date_of_birth) > new Date()) {
      errors.date_of_birth = "Date of birth cannot be in the future";
    }
  
    if (
      form.glucose === "" ||
      isNaN(form.glucose)
    ) {
      errors.glucose = "Glucose must be numeric";
    }
  
    if (
      form.haemoglobin === "" ||
      isNaN(form.haemoglobin)
    ) {
      errors.haemoglobin = "Haemoglobin must be numeric";
    }
  
    if (
      form.cholesterol === "" ||
      isNaN(form.cholesterol)
    ) {
      errors.cholesterol = "Cholesterol must be numeric";
    }
  
    return errors;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
  
    const validationErrors = validate();
  
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
  
    await onSave(form);
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <form className="patient-form" onSubmit={handleSubmit} noValidate>
      {errors._general && <div className="form-error-banner">{errors._general}</div>}

      <div className="form-grid">
        <div className="form-group full-width">
          <label>Full Name <span className="req">*</span></label>
          <input
            type="text" value={form.full_name} onChange={set('full_name')}
            placeholder="e.g. Priya Sharma" maxLength={100}
            className={errors.full_name ? 'error' : ''}
          />
          {errors.full_name && <span className="field-error">{errors.full_name}</span>}
        </div>

        <div className="form-group">
          <label>Date of Birth <span className="req">*</span></label>
          <input
            type="date" value={form.date_of_birth} onChange={set('date_of_birth')}
            max={today} className={errors.date_of_birth ? 'error' : ''}
          />
          {errors.date_of_birth && <span className="field-error">{errors.date_of_birth}</span>}
        </div>

        <div className="form-group">
          <label>Email Address <span className="req">*</span></label>
          <input
            type="email" value={form.email} onChange={set('email')}
            placeholder="patient@email.com"
            className={errors.email ? 'error' : ''}
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label>
            Glucose <span className="unit">(mg/dL)</span> <span className="req">*</span>
          </label>
          <input
            type="number" value={form.glucose} onChange={set('glucose')}
            placeholder="e.g. 95" step="0.1" min="20" max="600"
            className={errors.glucose ? 'error' : ''}
          />
          {errors.glucose && <span className="field-error">{errors.glucose}</span>}
          <span className="hint">Normal fasting: 70–99</span>
        </div>

        <div className="form-group">
          <label>
            Haemoglobin <span className="unit">(g/dL)</span> <span className="req">*</span>
          </label>
          <input
            type="number" value={form.haemoglobin} onChange={set('haemoglobin')}
            placeholder="e.g. 13.5" step="0.1" min="3" max="25"
            className={errors.haemoglobin ? 'error' : ''}
          />
          {errors.haemoglobin && <span className="field-error">{errors.haemoglobin}</span>}
          <span className="hint">Normal: 12–17.5 g/dL</span>
        </div>

        <div className="form-group">
          <label>
            Cholesterol <span className="unit">(mg/dL)</span> <span className="req">*</span>
          </label>
          <input
            type="number" value={form.cholesterol} onChange={set('cholesterol')}
            placeholder="e.g. 180" step="0.1" min="50" max="600"
            className={errors.cholesterol ? 'error' : ''}
          />
          {errors.cholesterol && <span className="field-error">{errors.cholesterol}</span>}
          <span className="hint">Desirable: &lt;200 mg/dL</span>
        </div>
      </div>

      <div className="ai-notice">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>
        </svg>
        AI health remarks will be auto-generated from blood test values upon saving.
      </div>

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? (
            <><span className="spinner" /> Analyzing…</>
          ) : (
            initial ? 'Update Patient' : 'Add Patient'
          )}
        </button>
      </div>
    </form>
  );
}

// ─── DeleteModal ─────────────────────────────────────────────────────────────

function DeleteModal({ patient, onConfirm, onCancel, loading }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal delete-modal" onClick={e => e.stopPropagation()}>
        <div className="delete-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
            <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
          </svg>
        </div>
        <h3>Delete Patient Record</h3>
        <p>Are you sure you want to permanently delete <strong>{patient.full_name}</strong>'s record? This cannot be undone.</p>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── RemarksModal ─────────────────────────────────────────────────────────────

function RemarksModal({ patient, onClose }) {
  const tag = riskTag(patient.remarks);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal remarks-modal" onClick={e => e.stopPropagation()}>
        <div className="remarks-header">
          <div>
            <h3>{patient.full_name}</h3>
            <span className="text-secondary" style={{ fontSize: '0.85rem' }}>
              DOB: {formatDate(patient.date_of_birth)} · Age {calcAge(patient.date_of_birth)}
            </span>
          </div>
          {tag && <span className={`risk-tag ${tag.cls}`}>{tag.label}</span>}
        </div>
        <div className="blood-values">
          <div className="bv-item">
            <span className="bv-label">Glucose</span>
            <span className="bv-val">{patient.glucose} <em>mg/dL</em></span>
          </div>
          <div className="bv-item">
            <span className="bv-label">Haemoglobin</span>
            <span className="bv-val">{patient.haemoglobin} <em>g/dL</em></span>
          </div>
          <div className="bv-item">
            <span className="bv-label">Cholesterol</span>
            <span className="bv-val">{patient.cholesterol} <em>mg/dL</em></span>
          </div>
        </div>
        <div className="remarks-body">
          <div className="remarks-label">AI Health Assessment</div>
          <p>{patient.remarks || 'No remarks available.'}</p>
        </div>
        <div className="disclaimer">
          ⚠ This assessment is AI-generated and is not a medical diagnosis. Always consult a qualified healthcare professional.
        </div>
        <button className="btn-primary" onClick={onClose} style={{ width: '100%', marginTop: '1rem' }}>
          Close
        </button>
      </div>
    </div>
  );
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [patients, setPatients] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingAction, setLoadingAction] = useState(false);
  const [listError, setListError] = useState('');

  const [modal, setModal] = useState(null); // null | 'add' | 'edit' | 'delete' | 'remarks'
  const [activePatient, setActivePatient] = useState(null);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);

  // ── fetch all ──
  const fetchPatients = useCallback(async () => {
    setLoadingList(true);
    setListError('');
    try {
      const data = await patientApi.getAll();
       
      setPatients(data);
    } catch {
      setListError('Failed to load patients. Is the backend running?');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => { fetchPatients(); }, [fetchPatients]);

  // ── toast ──
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── CRUD handlers ──
  const handleAdd = async (form) => {
    setLoadingAction(true);
    try {
      const newP = await patientApi.create(form);
      setPatients(ps => [newP, ...ps]);
      setModal(null);
      showToast('Patient record created successfully.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleUpdate = async (form) => {
    setLoadingAction(true);
    try {
      const updated = await patientApi.update(activePatient.id, form);
      setPatients(ps => ps.map(p => p.id === updated.id ? updated : p));
      setModal(null);
      showToast('Patient record updated.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleDelete = async () => {
    setLoadingAction(true);
    try {
      await patientApi.delete(activePatient.id);
      setPatients(ps => ps.filter(p => p.id !== activePatient.id));
      setModal(null);
      showToast('Patient record deleted.', 'info');
    } finally {
      setLoadingAction(false);
    }
  };

  // ── filtered list ──
  const filtered = patients.filter(p => {
    const q = search.toLowerCase();
    return (
      p.full_name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q)
    );
  });

  // ── render ──
  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
            <span>HealthPredict</span>
          </div>
          <div className="header-meta">AI-Powered Blood Test Analyzer</div>
        </div>
      </header>

      {/* Main */}
      <main className="app-main">
        <div className="page-title-row">
          <div>
            <h1>Patient Records</h1>
            <p className="subtitle">
              {patients.length} {patients.length === 1 ? 'record' : 'records'} in database
            </p>
          </div>
          <button className="btn-primary" onClick={() => { setActivePatient(null); setModal('add'); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Patient
          </button>
        </div>

        {/* Search */}
        <div className="search-row">
          <div className="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="text" placeholder="Search by name or email…"
              value={search} onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="clear-search" onClick={() => setSearch('')}>✕</button>
            )}
          </div>
        </div>

        {/* Table area */}
        {loadingList ? (
          <div className="state-box">
            <div className="big-spinner" />
            <p>Loading patient records…</p>
          </div>
        ) : listError ? (
          <div className="state-box error">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
            </svg>
            <p>{listError}</p>
            <button className="btn-primary" onClick={fetchPatients}>Retry</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
            </svg>
            <p>{search ? 'No patients match your search.' : 'No patient records yet. Add one to get started.'}</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Patient</th>
                  <th>Date of Birth</th>
                  <th>Glucose</th>
                  <th>Haemoglobin</th>
                  <th>Cholesterol</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => {
                  const tag = riskTag(p.remarks);
                  return (
                    <tr key={p.id}>
                      <td className="cell-num">{i + 1}</td>
                      <td className="cell-patient">
                        <div className="patient-avatar">{p.full_name[0].toUpperCase()}</div>
                        <div>
                          <div className="patient-name">{p.full_name}</div>
                          <div className="patient-email">{p.email}</div>
                        </div>
                      </td>
                      <td>
                        <div>{formatDate(p.date_of_birth)}</div>
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                          Age {calcAge(p.date_of_birth)}
                        </div>
                      </td>
                      <td className="cell-num">{p.glucose}</td>
                      <td className="cell-num">{p.haemoglobin}</td>
                      <td className="cell-num">{p.cholesterol}</td>
                      <td>
                        {tag
                          ? <span className={`risk-tag ${tag.cls}`}>{tag.label}</span>
                          : <span className="text-muted">—</span>
                        }
                      </td>
                      <td className="cell-actions">
                        <button
                          className="action-btn remarks-btn"
                          title="View AI Remarks"
                          onClick={() => { setActivePatient(p); setModal('remarks'); }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                            <circle cx="12" cy="12" r="3"/>
                          </svg>
                        </button>
                        <button
                          className="action-btn edit-btn"
                          title="Edit"
                          onClick={() => { setActivePatient(p); setModal('edit'); }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button
                          className="action-btn delete-btn"
                          title="Delete"
                          onClick={() => { setActivePatient(p); setModal('delete'); }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Add/Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal form-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{modal === 'edit' ? 'Edit Patient Record' : 'New Patient Record'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <PatientForm
              initial={modal === 'edit' ? {
                full_name: activePatient.full_name,
                date_of_birth: activePatient.date_of_birth,
                email: activePatient.email,
                glucose: activePatient.glucose,
                haemoglobin: activePatient.haemoglobin,
                cholesterol: activePatient.cholesterol,
              } : null}
              onSave={modal === 'edit' ? handleUpdate : handleAdd}
              onCancel={() => setModal(null)}
              loading={loadingAction}
            />
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {modal === 'delete' && activePatient && (
        <DeleteModal
          patient={activePatient}
          onConfirm={handleDelete}
          onCancel={() => setModal(null)}
          loading={loadingAction}
        />
      )}

      {/* Remarks Modal */}
      {modal === 'remarks' && activePatient && (
        <RemarksModal patient={activePatient} onClose={() => setModal(null)} />
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
      )}
    </div>
  );
}