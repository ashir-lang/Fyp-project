import { useEffect, useState } from 'react';
import api from '../../services/api';
import Modal from '../../components/Modal';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    section: 'A',
    department_id: '',
    student_strength: 45,
    semester_number: 1,
    subject_ids: [],
  });

  const load = async () => {
    const [cRes, dRes, sRes] = await Promise.all([api.get('/classes'), api.get('/departments'), api.get('/subjects')]);
    setClasses(cRes.data);
    setDepartments(dRes.data);
    setSubjects(sRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      section: 'A',
      department_id: departments[0]?.id || '',
      student_strength: 45,
      semester_number: 1,
      subject_ids: [],
    });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name,
      section: c.section,
      department_id: c.department_id || '',
      student_strength: c.student_strength,
      semester_number: c.semester_number,
      subject_ids: (c.subjects || []).map((s) => s.id),
    });
    setModalOpen(true);
  };

  const toggleSubject = (id) => {
    setForm((prev) => ({
      ...prev,
      subject_ids: prev.subject_ids.includes(id)
        ? prev.subject_ids.filter((x) => x !== id)
        : [...prev.subject_ids, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editing) {
      await api.put(`/classes/${editing.id}`, form);
    } else {
      await api.post('/classes', form);
    }
    setModalOpen(false);
    load();
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this class?')) {
      await api.delete(`/classes/${id}`);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Class & Section Management</h1>
          <p className="text-sm text-slate-500">Manage classes, sections, student strength, and assigned subjects.</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer">
          <Plus className="w-4 h-4" /> Add Class
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-6 py-3.5">Class & Section</th>
              <th className="px-6 py-3.5">Department</th>
              <th className="px-6 py-3.5">Strength</th>
              <th className="px-6 py-3.5">Assigned Subjects</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {classes.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-semibold text-slate-900">{c.name} — Sec {c.section}</td>
                <td className="px-6 py-4">{c.department_name || '—'}</td>
                <td className="px-6 py-4">{c.student_strength} students</td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-1">
                    {(c.subjects || []).map((s) => (
                      <span key={s.id} className="px-2 py-0.5 text-xs rounded-full bg-indigo-50 text-indigo-700">
                        {s.code}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button onClick={() => openEdit(c)} className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(c.id)} className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Class' : 'Add Class'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Class Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="e.g. BSCS-5" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Section</label>
              <input required value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="A" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
              <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student Strength</label>
              <input type="number" min={1} required value={form.student_strength} onChange={(e) => setForm({ ...form, student_strength: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Assign Subjects</label>
            <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
              {subjects.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-sm p-1 hover:bg-slate-50 rounded cursor-pointer">
                  <input type="checkbox" checked={form.subject_ids.includes(s.id)} onChange={() => toggleSubject(s.id)} />
                  <span className="font-medium">{s.code}</span> — {s.name}
                </label>
              ))}
            </div>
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
