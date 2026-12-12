import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { formatTime12h } from '../../utils/timeFormat';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function TeacherTimetable() {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState([]);

  useEffect(() => {
    if (user?.teacher?.id) {
      api.get(`/timetable?teacher_id=${user.teacher.id}`).then((res) => setTimetable(res.data));
    }
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Personal Weekly Timetable</h1>
        <p className="text-sm text-slate-500">View your assigned classes, subjects, and rooms across the week.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {DAYS.map((day) => {
          const daySlots = timetable.filter((t) => t.day_of_week === day);
          return (
            <div key={day} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
              <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">{day}</h3>
              {daySlots.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No classes</p>
              ) : (
                daySlots.map((slot) => (
                  <div key={slot.id} className="p-3 rounded-lg bg-indigo-50 border border-indigo-100 space-y-1">
                    <p className="text-xs font-semibold text-indigo-700">
                      {formatTime12h(slot.start_time)} - {formatTime12h(slot.end_time)}
                    </p>
                    <p className="text-sm font-bold text-slate-900">{slot.subject_code}</p>
                    <p className="text-xs text-slate-700">{slot.subject_name}</p>
                    <p className="text-xs text-slate-500">
                      {slot.class_name} ({slot.class_section}) • {slot.room_number}
                    </p>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
