import { useEffect, useState } from 'react';
import api from '../../services/api';
import { formatTime12h } from '../../utils/timeFormat';
import { Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function TimetableGenerator() {
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');
  const [timetable, setTimetable] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    api.get('/semesters').then((res) => {
      setSemesters(res.data);
      if (res.data.length > 0) {
        setSelectedSemester(res.data[0].id);
      }
    });
  }, []);

  const fetchTimetable = (semId) => {
    if (!semId) return;
    api.get(`/timetable?semester_id=${semId}`).then((res) => setTimetable(res.data));
  };

  useEffect(() => {
    fetchTimetable(selectedSemester);
  }, [selectedSemester]);

  const handleGenerate = async () => {
    setGenerating(true);
    setStatusMsg(null);
    try {
      const res = await api.post('/timetable/generate', { semester_id: selectedSemester });
      setStatusMsg({ type: 'success', text: res.data.message });
      fetchTimetable(selectedSemester);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to generate timetable.' });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI-Based Timetable Generator</h1>
          <p className="text-sm text-slate-500">Powered by Python + FastAPI + Google OR-Tools CP-SAT Solver.</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.academic_year})</option>
            ))}
          </select>

          <button
            onClick={handleGenerate}
            disabled={generating || !selectedSemester}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Solving Constraints...' : 'Generate AI Timetable'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-xl border flex items-center gap-2 text-sm ${
          statusMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          {statusMsg.text}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-6 py-3.5">Day & Time</th>
              <th className="px-6 py-3.5">Class</th>
              <th className="px-6 py-3.5">Subject</th>
              <th className="px-6 py-3.5">Teacher</th>
              <th className="px-6 py-3.5">Room</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {timetable.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                  No timetable generated yet for this semester. Click "Generate AI Timetable" above.
                </td>
              </tr>
            ) : (
              timetable.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900">{row.day_of_week}</div>
                    <div className="text-xs text-slate-500">{formatTime12h(row.start_time)} - {formatTime12h(row.end_time)}</div>
                  </td>
                  <td className="px-6 py-4 font-medium">{row.class_name} ({row.class_section})</td>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-indigo-600">{row.subject_code}</span> — {row.subject_name}
                  </td>
                  <td className="px-6 py-4">{row.teacher_name}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                      {row.room_number} ({row.room_type})
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
