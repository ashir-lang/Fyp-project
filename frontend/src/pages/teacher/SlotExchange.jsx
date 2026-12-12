import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { formatTime12h } from '../../utils/timeFormat';
import { ArrowLeftRight, Check, X, AlertCircle } from 'lucide-react';

export default function SlotExchange() {
  const { user } = useAuth();
  const [mySlots, setMySlots] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({ requester_timetable_id: '', target_teacher_id: '', reason: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    if (!user?.teacher?.id) return;
    const [ttRes, tRes, exRes] = await Promise.all([
      api.get(`/timetable?teacher_id=${user.teacher.id}`),
      api.get('/teachers'),
      api.get('/exchanges'),
    ]);
    setMySlots(ttRes.data);
    setTeachers(tRes.data.filter((t) => t.id !== user.teacher.id));
    setRequests(exRes.data);
  };

  useEffect(() => {
    load();
  }, [user]);

  const acceptedCount = requests.filter((r) => r.status === 'accepted').length;

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const selectedSlot = mySlots.find((s) => s.id === Number(form.requester_timetable_id));
    if (!selectedSlot) return;

    try {
      await api.post('/exchanges', {
        requester_timetable_id: selectedSlot.id,
        class_id: selectedSlot.class_id,
        target_teacher_id: Number(form.target_teacher_id),
        reason: form.reason,
      });
      setSuccess('Slot exchange request sent successfully.');
      setForm({ requester_timetable_id: '', target_teacher_id: '', reason: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create exchange request.');
    }
  };

  const handleRespond = async (id, status) => {
    setError('');
    try {
      await api.put(`/exchanges/${id}/respond`, { status });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to respond.');
    }
  };

  const received = requests.filter((r) => r.target_teacher_id === user?.teacher?.id);
  const sent = requests.filter((r) => r.requester_teacher_id === user?.teacher?.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Smart Slot Exchange</h1>
          <p className="text-sm text-slate-500">Request slot swaps with colleagues (Max 2 successful exchanges allowed).</p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
          Successful Exchanges: {acceptedCount} / 2
        </span>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}
      {success && <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{success}</div>}

      {/* Create Request */}
      <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <ArrowLeftRight className="w-5 h-5 text-indigo-600" /> Create Exchange Request
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Select Your Class / Slot</label>
            <select
              required
              value={form.requester_timetable_id}
              onChange={(e) => setForm({ ...form, requester_timetable_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Choose a scheduled slot</option>
              {mySlots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.day_of_week} {formatTime12h(s.start_time)} — {s.subject_code} ({s.class_name}-{s.class_section})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Select Exchange Teacher</label>
            <select
              required
              value={form.target_teacher_id}
              onChange={(e) => setForm({ ...form, target_teacher_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Choose a teacher</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.full_name} ({t.department_code})</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
          <input
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="e.g. Academic conference / personal commitment"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <button type="submit" disabled={acceptedCount >= 2} className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 cursor-pointer">
          Send Exchange Request
        </button>
      </form>

      {/* Received Requests */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Received Requests</h2>
        {received.length === 0 ? (
          <p className="text-sm text-slate-400">No received exchange requests.</p>
        ) : (
          <div className="space-y-3">
            {received.map((r) => (
              <div key={r.id} className="p-4 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    From {r.requester_name} • {r.requester_subject_code} ({r.class_name}-{r.class_section})
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.requester_day} {r.requester_start_time.slice(0, 5)} - {r.requester_end_time.slice(0, 5)} • Room {r.requester_room}
                  </p>
                  {r.reason && <p className="text-xs text-slate-600 mt-1">Reason: {r.reason}</p>}
                </div>
                {r.status === 'pending' ? (
                  <div className="flex gap-2">
                    <button onClick={() => handleRespond(r.id, 'accepted')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 cursor-pointer">
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button onClick={() => handleRespond(r.id, 'declined')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 cursor-pointer">
                      <X className="w-3.5 h-3.5" /> Decline
                    </button>
                  </div>
                ) : (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                    r.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {r.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Exchange History (Sent) */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Sent Exchange History</h2>
        {sent.length === 0 ? (
          <p className="text-sm text-slate-400">No sent requests yet.</p>
        ) : (
          <div className="space-y-3">
            {sent.map((r) => (
              <div key={r.id} className="p-4 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    To {r.target_name} • {r.requester_subject_code} ({r.class_name}-{r.class_section})
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.requester_day} {r.requester_start_time.slice(0, 5)} - {r.requester_end_time.slice(0, 5)}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                  r.status === 'accepted'
                    ? 'bg-emerald-100 text-emerald-700'
                    : r.status === 'declined'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-700'
                }`}>
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
