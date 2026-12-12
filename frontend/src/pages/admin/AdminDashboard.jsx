import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Users, Building2, BookOpen, DoorOpen, GraduationCap, CalendarCheck } from 'lucide-react';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/overview')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-slate-500">Loading dashboard overview...</div>;
  }

  const stats = data?.stats || {};
  const cards = [
    { label: 'Total Teachers', value: stats.totalTeachers ?? 0, icon: Users, color: 'bg-blue-500' },
    { label: 'Total Departments', value: stats.totalDepartments ?? 0, icon: Building2, color: 'bg-indigo-500' },
    { label: 'Total Subjects', value: stats.totalSubjects ?? 0, icon: BookOpen, color: 'bg-emerald-500' },
    { label: 'Total Classrooms', value: stats.totalClassrooms ?? 0, icon: DoorOpen, color: 'bg-amber-500' },
    { label: 'Total Classes', value: stats.totalClasses ?? 0, icon: GraduationCap, color: 'bg-purple-500' },
    { label: 'Scheduled Slots', value: stats.totalScheduledSlots ?? 0, icon: CalendarCheck, color: 'bg-rose-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard Overview</h1>
          <p className="text-sm text-slate-500">Manage university resources, faculty, and AI timetable generation.</p>
        </div>
        {data?.activeSemester && (
          <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            Active Semester: {data.activeSemester.name} ({data.activeSemester.academic_year})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${card.color} text-white flex items-center justify-center shrink-0`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
