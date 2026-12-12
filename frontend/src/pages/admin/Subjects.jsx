import { useEffect, useState } from 'react';
import api from '../../services/api';
import Modal from '../../components/Modal';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    code: '',
    name: '',
    department_id: '',
    teacher_id: '',
    credit_hours: 3,
    subject_type: 'Theory',
    requires_lab: false,
    requires_multimedia: false,
  });

  const load = async () => {
    const [sRes, dRes, tRes] = await Promise.all([api.get('/subjects'), api.get('/departments'), api.get('/teachers')]);
    setSubjects(sRes.data);
    setDepartments(dRes.data);
    setTeachers(tRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      department_id: departments[0]?.id || '',
      teacher_id: teachers[0]?.id || '',
      credit_hours: 3,
      subject_type: 'Theory',
      requires_lab: false,
      requires_multimedia: false,
    });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      code: s.code,
      name: s.name,
      department_id: s.department_id || '',
      teacher_id: s.teacher_id || '',
      credit_hours: s.credit_hours,
      subject_type: s.subject_type,
      requires_lab: s.requires_lab,
      requires_multimedia: s.requires_multimedia,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await api.put(`/subjects/${editing.id}`, form);
      } else {
        await api.post('/subjects', form);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save subject.');
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this subject?')) {
      await api.delete(`/subjects/${id}`);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subject Management</h1>
          <p className="text-sm text-slate-500">Define credit hours, lab/multimedia requirements, and assign teachers.</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer">
          <Plus className="w-4 h-4" /> Add Subject
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-6 py-3.5">Code</th>
              <th className="px-6 py-3.5">Subject Name</th>
              <th className="px-6 py-3.5">Type & Credits</th>
              <th className="px-6 py-3.5">Requirements</th>
              <th className="px-6 py-3.5">Assigned Teacher</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {subjects.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-semibold text-indigo-600">{s.code}</td>
                <td className="px-6 py-4 font-medium text-slate-900">{s.name}</td>
                <td className="px-6 py-4">{s.subject_type} • {s.credit_hours} hrs</td>
                <td className="px-6 py-4 space-x-1">
                  {s.requires_lab && <span className="px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-800">Lab</span>}
                  {s.requires_multimedia && <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800">Multimedia</span>}
                  {!s.requires_lab && !s.requires_multimedia && <span className="text-slate-400">Standard</span>}
                </td>
                <td className="px-6 py-4">{s.teacher_name || 'Unassigned'}</td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button onClick={() => openEdit(s)} className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(s.id)} className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Subject' : 'Add Subject'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject Code</label>
              <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Credit Hours</label>
              <input type="number" min={1} max={6} required value={form.credit_hours} onChange={(e) => setForm({ ...form, credit_hours: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Subject Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <select value={form.subject_type} onChange={(e) => setForm({ ...form, subject_type: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="Theory">Theory</option>
                <option value="Practical">Practical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Assigned Teacher</label>
              <select value={form.teacher_id} onChange={(e) => setForm({ ...form, teacher_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="">Select Teacher</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.full_name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.requires_lab} onChange={(e) => setForm({ ...form, requires_lab: e.target.checked })} />
              Requires Laboratory
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.requires_multimedia} onChange={(e) => setForm({ ...form, requires_multimedia: e.target.checked })} />
              Requires Multimedia
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 cursor-pointer">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
