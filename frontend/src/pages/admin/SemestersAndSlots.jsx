import { useEffect, useState } from 'react';
import api from '../../services/api';
import { formatTime12h } from '../../utils/timeFormat';
import { Plus, Trash2 } from 'lucide-react';

export default function SemestersAndSlots() {
  const [semesters, setSemesters] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');
  const [semForm, setSemForm] = useState({ name: '', academic_year: '2026-2027' });
  const [slotForm, setSlotForm] = useState({
    day_of_week: 'Monday',
    start_time: '08:30',
    end_time: '09:30',
    is_break: false,
    label: 'Slot',
  });

  const loadSemesters = async () => {
    const res = await api.get('/semesters');
    setSemesters(res.data);
    if (res.data.length > 0 && !selectedSemester) {
      setSelectedSemester(res.data[0].id);
    }
  };

  const loadSlots = async (semId) => {
    if (!semId) return;
    const res = await api.get(`/timeslots?semester_id=${semId}`);
    setSlots(res.data);
  };

  useEffect(() => {
    loadSemesters();
  }, []);

  useEffect(() => {
    loadSlots(selectedSemester);
  }, [selectedSemester]);

  const handleCreateSemester = async (e) => {
    e.preventDefault();
    await api.post('/semesters', { ...semForm, is_active: true });
    setSemForm({ name: '', academic_year: '2026-2027' });
    loadSemesters();
  };

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    await api.post('/timeslots', { ...slotForm, semester_id: selectedSemester });
    loadSlots(selectedSemester);
  };

  const handleDeleteSlot = async (id) => {
    await api.delete(`/timeslots/${id}`);
    loadSlots(selectedSemester);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Time Slot & Semester Management</h1>
        <p className="text-sm text-slate-500">Define semesters, academic years, working days, time slots, and break times.</p>
      </div>

      {/* Semester Creation */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Semesters</h2>
        <form onSubmit={handleCreateSemester} className="flex flex-wrap gap-3">
          <input required placeholder="Semester Name (e.g. Spring 2027)" value={semForm.name} onChange={(e) => setSemForm({ ...semForm, name: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm flex-1 min-w-48" />
          <input required placeholder="Academic Year" value={semForm.academic_year} onChange={(e) => setSemForm({ ...semForm, academic_year: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm w-40" />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 cursor-pointer">
            <Plus className="w-4 h-4" /> Add Semester
          </button>
        </form>

        <div className="flex flex-wrap gap-2 pt-2">
          {semesters.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSemester(s.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium border cursor-pointer ${
                Number(selectedSemester) === s.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {s.name} ({s.academic_year})
            </button>
          ))}
        </div>
      </div>

      {/* Time Slots */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Time Slots</h2>
        <form onSubmit={handleCreateSlot} className="flex flex-wrap items-center gap-3">
          <select value={slotForm.day_of_week} onChange={(e) => setSlotForm({ ...slotForm, day_of_week: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <input type="time" required value={slotForm.start_time} onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input type="time" required value={slotForm.end_time} onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input placeholder="Label (e.g. Slot 1)" value={slotForm.label} onChange={(e) => setSlotForm({ ...slotForm, label: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm w-36" />
          <label className="flex items-center gap-1.5 text-sm text-slate-700">
            <input type="checkbox" checked={slotForm.is_break} onChange={(e) => setSlotForm({ ...slotForm, is_break: e.target.checked })} />
            Break
          </label>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 cursor-pointer">
            <Plus className="w-4 h-4" /> Add Slot
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {slots.map((sl) => (
            <div key={sl.id} className={`p-3 rounded-lg border flex items-center justify-between ${sl.is_break ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
              <div>
                <p className="text-sm font-semibold text-slate-900">{sl.day_of_week} • {formatTime12h(sl.start_time)} - {formatTime12h(sl.end_time)}</p>
                <p className="text-xs text-slate-500">{sl.label || 'Class Slot'} {sl.is_break ? '(Break)' : ''}</p>
              </div>
              <button onClick={() => handleDeleteSlot(sl.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
