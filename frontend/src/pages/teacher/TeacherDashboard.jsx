import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { CalendarDays, ArrowLeftRight, BookOpen, Clock } from 'lucide-react';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState([]);
  const [exchanges, setExchanges] = useState([]);

  useEffect(() => {
    if (user?.teacher?.id) {
      api.get(`/timetable?teacher_id=${user.teacher.id}`).then((res) => setTimetable(res.data));
      api.get('/exchanges').then((res) => setExchanges(res.data));
    }
  }, [user]);

  const acceptedCount = exchanges.filter((e) => e.status === 'accepted').length;
  const pendingReceived = exchanges.filter(
    (e) => e.status === 'pending' && e.target_teacher_id === user?.teacher?.id
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.full_name}</h1>
        <p className="text-sm text-slate-500">
          {user?.teacher?.designation} • {user?.teacher?.department_name || 'Department'} • Employee Code:{' '}
          <span className="font-semibold text-indigo-600">{user?.teacher?.employee_code}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-500 text-white flex items-center justify-center">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Weekly Classes</p>
            <p className="text-2xl font-bold text-slate-900">{timetable.length}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Max Workload</p>
            <p className="text-2xl font-bold text-slate-900">{user?.teacher?.max_workload_hours ?? 18} hrs</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Pending Requests</p>
            <p className="text-2xl font-bold text-slate-900">{pendingReceived}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-purple-500 text-white flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Exchanges Used</p>
            <p className="text-2xl font-bold text-slate-900">{acceptedCount} / 2</p>
          </div>
        </div>
      </div>
    </div>
  );
}
