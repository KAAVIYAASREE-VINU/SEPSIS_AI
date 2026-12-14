import React, { useCallback, useEffect, useState } from 'react';
import { AlertOctagon, CheckCircle2, ExternalLink, RefreshCw } from 'lucide-react';
import { Patient } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import { TrendIndicator } from '../components/TrendIndicator';
import {
  acknowledgeAlertApi,
  BackendAlertResponse,
  fetchAlerts,
} from '../services/api';
import { mapRiskLevel, mapTrend } from '../services/mappers';

interface AlertsPageProps {
  patients: Patient[];
  onViewProfile: (patientId: string) => void;
  onAlertsUpdated?: () => void;
}

const formatAlertTime = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
};

export const Alerts: React.FC<AlertsPageProps> = ({
  onViewProfile,
  onAlertsUpdated,
}) => {
  const [alerts, setAlerts] = useState<BackendAlertResponse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showAcknowledged, setShowAcknowledged] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchAlerts(showAcknowledged ? undefined : false);
      setAlerts(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts from backend');
    } finally {
      setLoading(false);
    }
  }, [showAcknowledged]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleAcknowledge = async (alertId: number) => {
    setBusyId(alertId);
    setError(null);
    try {
      const updated = await acknowledgeAlertApi(alertId);
      if (showAcknowledged) {
        setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
      } else {
        setAlerts((prev) => prev.filter((a) => a.id !== alertId));
      }
      onAlertsUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to acknowledge alert');
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="space-y-6">
      <div className="bg-[#fff7f7] border border-red-300 rounded-[6px] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[4px] bg-red-100 text-red-700 border border-red-200 flex items-center justify-center">
            <AlertOctagon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-red-950">
              Hospital Sepsis Alert Registry
            </h2>
            <p className="text-xs text-red-900 mt-0.5">
              Persisted high-risk (Score ≥ 65) and rapid deterioration (Delta ≥ +20 pts) alerts synced with SQLite.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-1.5 text-xs font-mono text-red-950 bg-white px-2.5 py-1 border border-red-200 rounded-[4px] cursor-pointer">
            <input
              type="checkbox"
              checked={showAcknowledged}
              onChange={(e) => setShowAcknowledged(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Include Acknowledged</span>
          </label>
          <button
            type="button"
            onClick={loadAlerts}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 rounded-[4px]"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh</span>
          </button>
          <span className="text-xs font-mono font-bold px-2.5 py-1 bg-white text-red-800 border border-red-300 rounded-[4px]">
            {activeCount} Unacknowledged
          </span>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-[4px] text-xs font-mono text-red-800">
          {error}
        </div>
      )}

      <div id="alerts-table-container" className="bg-white rounded-[6px] border border-[#e2e8f0] overflow-hidden">
        <div className="p-4 border-b border-[#e2e8f0] bg-white flex items-center justify-between">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#475569]">
              Active Escalation Queue
            </h3>
            <p className="text-xs text-[#64748b]">
              Acknowledge alerts to persist acknowledgment timestamps in the backend database
            </p>
          </div>
          <span className="text-xs font-mono text-[#64748b]">Backend synced</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-mono uppercase tracking-wider text-[#475569]">
                <th className="py-2.5 px-4">Patient ID</th>
                <th className="py-2.5 px-4">Patient Name</th>
                <th className="py-2.5 px-4">Risk Score</th>
                <th className="py-2.5 px-4">Type / Level</th>
                <th className="py-2.5 px-4">Trend</th>
                <th className="py-2.5 px-4">Triggered</th>
                <th className="py-2.5 px-4">Ward / Unit</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#64748b] font-mono">
                    Loading alerts from backend…
                  </td>
                </tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#64748b] font-mono">
                    No matching alerts in database.
                  </td>
                </tr>
              ) : (
                alerts.map((alert) => {
                  const score = alert.risk_score ?? 0;
                  const level = mapRiskLevel(alert.risk_level ?? (score >= 65 ? 'HIGH' : 'MODERATE'));
                  const trend = mapTrend(alert.trend_direction, alert.risk_delta ?? undefined);
                  const wardText = [alert.ward, alert.unit].filter(Boolean).join(' — ') || 'General Ward';

                  return (
                    <tr
                      key={alert.id}
                      id={`alert-row-${alert.id}`}
                      className={alert.acknowledged ? 'bg-slate-50/60 opacity-75' : 'hover:bg-[#fff9f9] transition-colors'}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-[#0f172a]">{alert.patient_id}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1e293b]">{alert.patient_name || alert.patient_id}</div>
                        <div className="text-[11px] text-[#64748b] line-clamp-1">{alert.message}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-base font-extrabold text-red-700">{score.toFixed(1)}</span>
                        <span className="text-[10px] text-[#64748b] font-mono"> /100</span>
                      </td>
                      <td className="py-3 px-4 space-y-1">
                        <RiskBadge level={level} size="sm" />
                        <div className="text-[10px] font-mono text-[#64748b]">{alert.alert_type}</div>
                      </td>
                      <td className="py-3 px-4">
                        <TrendIndicator trend={trend} delta={alert.risk_delta ?? undefined} size="sm" />
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#475569]">
                        {formatAlertTime(alert.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#1e293b]">{wardText}</div>
                        <div className="text-[11px] font-mono text-[#64748b]">{alert.bed || 'Bed —'}</div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        {alert.acknowledged ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-[4px]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Ack</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === alert.id}
                            onClick={() => handleAcknowledge(alert.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-50 rounded-[4px] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{busyId === alert.id ? 'Saving…' : 'Acknowledge'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onViewProfile(alert.patient_id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-[4px] cursor-pointer"
                        >
                          <span>Profile</span>
                          <ExternalLink className="w-3 h-3 text-teal-700" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
