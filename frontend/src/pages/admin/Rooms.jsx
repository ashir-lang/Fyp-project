import { useEffect, useState } from 'react';
import api from '../../services/api';
import Modal from '../../components/Modal';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    room_number: '',
    building: 'Academic Block A',
    room_type: 'Classroom',
    capacity: 50,
    has_multimedia: false,
  });

  const load = () => api.get('/rooms').then((res) => setRooms(res.data));

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ room_number: '', building: 'Academic Block A', room_type: 'Classroom', capacity: 50, has_multimedia: false });
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      room_number: r.room_number,
      building: r.building,
      room_type: r.room_type,
      capacity: r.capacity,
      has_multimedia: r.has_multimedia,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editing) {
      await api.put(`/rooms/${editing.id}`, form);
    } else {
      await api.post('/rooms', form);
    }
    setModalOpen(false);
    load();
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this room?')) {
      await api.delete(`/rooms/${id}`);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Room & Facilities Management</h1>
          <p className="text-sm text-slate-500">Manage classrooms, laboratories, lecture theatres, capacity, and multimedia.</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer">
          <Plus className="w-4 h-4" /> Add Room
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-6 py-3.5">Room #</th>
              <th className="px-6 py-3.5">Building</th>
              <th className="px-6 py-3.5">Type</th>
              <th className="px-6 py-3.5">Capacity</th>
              <th className="px-6 py-3.5">Multimedia</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rooms.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-semibold text-indigo-600">{r.room_number}</td>
                <td className="px-6 py-4">{r.building}</td>
                <td className="px-6 py-4">{r.room_type}</td>
                <td className="px-6 py-4">{r.capacity} seats</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-0.5 text-xs rounded-full ${r.has_multimedia ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {r.has_multimedia ? 'Available' : 'No'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button onClick={() => openEdit(r)} className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(r.id)} className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Room' : 'Add Room'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Room Number</label>
              <input required value={form.room_number} onChange={(e) => setForm({ ...form, room_number: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="e.g. CR-101" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Building</label>
              <input required value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Room Type</label>
              <select value={form.room_type} onChange={(e) => setForm({ ...form, room_type: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="Classroom">Classroom</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Lecture Theatre">Lecture Theatre</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Capacity</label>
              <input type="number" min={1} required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.has_multimedia} onChange={(e) => setForm({ ...form, has_multimedia: e.target.checked })} />
            Has Multimedia / Projector
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 cursor-pointer">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
