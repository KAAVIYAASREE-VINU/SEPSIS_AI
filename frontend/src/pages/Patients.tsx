import React, { useState } from 'react';
import { Patient } from '../types';
import { PatientTable } from '../components/PatientTable';
import { createPatientApi } from '../services/api';
import { UserPlus, X } from 'lucide-react';

interface PatientsPageProps {
  patients: Patient[];
  onViewProfile: (patientId: string) => void;
}

export const Patients: React.FC<PatientsPageProps> = ({ patients, onViewProfile }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [wardFilter, setWardFilter] = useState('ALL');
  const [trendFilter, setTrendFilter] = useState('ALL');

  const [showAddForm, setShowAddForm] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [age, setAge] = useState('54');
  const [gender, setGender] = useState<'M' | 'F' | 'Other'>('F');
  const [ward, setWard] = useState('ICU');
  const [unit, setUnit] = useState('MICU');
  const [bed, setBed] = useState('B-12');
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setFormMsg('Patient name is required.');
      return;
    }
    setSaving(true);
    setFormMsg(null);
    try {
      await createPatientApi({
        display_name: displayName.trim(),
        age: Math.max(0, Math.min(130, parseInt(age, 10) || 0)),
        gender,
        ward: ward.trim() || undefined,
        unit: unit.trim() || undefined,
        bed: bed.trim() || undefined,
      });
      setDisplayName('');
      setShowAddForm(false);
      window.location.reload();
    } catch (err) {
      setFormMsg(err instanceof Error ? err.message : 'Failed to register patient');
    } finally {
      setSaving(false);
    }
  };

  // Filter patients based on user inputs
  const filteredPatients = patients.filter((patient) => {
    // Search query matching ID or Name
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = patient.id.toLowerCase().includes(q);
      const matchName = patient.name.toLowerCase().includes(q);
      if (!matchId && !matchName) return false;
    }

    // Risk filter
    if (riskFilter !== 'ALL' && patient.latestRiskLevel !== riskFilter) {
      return false;
    }

    // Ward filter
    if (wardFilter !== 'ALL' && patient.ward !== wardFilter) {
      return false;
    }

    // Trend filter
    if (trendFilter !== 'ALL' && patient.latestTrend !== trendFilter) {
      return false;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-[6px] border border-[#e2e8f0] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-[#0f172a]">
            Patient Cohort Directory
          </h2>
          <p className="text-xs text-[#64748b]">
            Comprehensive census across ICU, Emergency, and Step-down Inpatient Wards
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-[#64748b]">Active Census:</span>
          <span className="font-bold text-[#0f172a]">{patients.length} Inpatients</span>
        </div>
      </div>

            <div className="bg-white p-4 rounded-[6px] border border-[#e2e8f0] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-[#0f172a]">
            Inpatient Registry
          </h2>
          <p className="text-xs text-[#64748b]">
            Active monitored patients ({filteredPatients.length} shown)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold bg-teal-700 hover:bg-teal-800 text-white rounded-[4px] cursor-pointer"
        >
          {showAddForm ? <X className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
          <span>{showAddForm ? 'Close Form' : 'Add Patient'}</span>
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleCreatePatient} className="bg-white p-4 rounded-[6px] border border-teal-200 space-y-3">
          <div className="text-xs font-mono font-bold uppercase tracking-wider text-teal-900">
            Register New Patient (POST /api/patients)
          </div>
          {formMsg && (
            <div className="text-xs font-mono text-red-700 bg-red-50 border border-red-200 p-2 rounded">
              {formMsg}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              placeholder="Full Name (e.g. Aarav Nair)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-[4px] font-mono"
            />
            <input
              type="number"
              min={0}
              max={130}
              placeholder="Age"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-[4px] font-mono"
            />
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'M' | 'F' | 'Other')}
              className="px-3 py-1.5 border border-slate-300 rounded-[4px] font-mono bg-white"
            >
              <option value="F">Female (F)</option>
              <option value="M">Male (M)</option>
              <option value="Other">Other</option>
            </select>
            <input
              type="text"
              placeholder="Ward (e.g. ICU)"
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-[4px] font-mono"
            />
            <input
              type="text"
              placeholder="Unit (e.g. MICU)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-[4px] font-mono"
            />
            <input
              type="text"
              placeholder="Bed (e.g. B-12)"
              value={bed}
              onChange={(e) => setBed(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-[4px] font-mono"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-3.5 py-1.5 text-xs font-mono font-semibold bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-[4px] cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save Patient'}
            </button>
          </div>
        </form>
      )}

      <PatientTable
        patients={filteredPatients}
        onViewProfile={onViewProfile}
        showAgeColumn={true}
        showFilters={true}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        riskFilter={riskFilter}
        onRiskFilterChange={setRiskFilter}
        wardFilter={wardFilter}
        onWardFilterChange={setWardFilter}
        trendFilter={trendFilter}
        onTrendFilterChange={setTrendFilter}
        title="Hospital-Wide Patient Monitoring Registry"
        subtitle="Filter cohort by clinical unit, trajectory slope, or sepsis risk stratification"
      />
    </div>
  );
};
