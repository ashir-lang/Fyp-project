from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from ortools.sat.python import cp_model

app = FastAPI(
    title="AI Timetable Generation Service",
    description="Google OR-Tools CP-SAT Solver for University Timetable Scheduling",
    version="1.0.0",
)


class Teacher(BaseModel):
    id: int
    full_name: str
    max_workload_hours: int
    availability: Dict[str, List[str]] = {}


class Subject(BaseModel):
    id: int
    code: str
    name: str
    teacher_id: Optional[int] = None
    credit_hours: int
    subject_type: str
    requires_lab: bool = False
    requires_multimedia: bool = False


class ClassGroup(BaseModel):
    id: int
    name: str
    section: str
    student_strength: int


class ClassSubject(BaseModel):
    class_id: int
    subject_id: int


class Room(BaseModel):
    id: int
    room_number: str
    room_type: str
    capacity: int
    has_multimedia: bool = False


class TimeSlot(BaseModel):
    id: int
    day_of_week: str
    start_time: str
    end_time: str


class TimetableRequest(BaseModel):
    semester_id: int
    teachers: List[Teacher]
    subjects: List[Subject]
    classes: List[ClassGroup]
    class_subjects: List[ClassSubject]
    rooms: List[Room]
    time_slots: List[TimeSlot]


def is_teacher_available(teacher: Teacher, slot: TimeSlot) -> bool:
    day_windows = teacher.availability.get(slot.day_of_week, [])
    if not day_windows:
        return False
    slot_start = slot.start_time[:5]
    slot_end = slot.end_time[:5]
    for window in day_windows:
        if "-" in window:
            w_start, w_end = window.split("-")
            if w_start.strip() <= slot_start and slot_end <= w_end.strip():
                return True
    return False


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ai-timetable-ortools"}


@app.post("/generate-timetable")
def generate_timetable(req: TimetableRequest):
    model = cp_model.CpModel()

    teachers_map = {t.id: t for t in req.teachers}
    subjects_map = {s.id: s for s in req.subjects}
    classes_map = {c.id: c for c in req.classes}
    rooms_map = {r.id: r for r in req.rooms}
    slots_map = {ts.id: ts for ts in req.time_slots}

    # Decision variables: x[(class_id, subject_id, room_id, slot_id)] = 1 if scheduled
    x: Dict[tuple, Any] = {}

    for cs in req.class_subjects:
        c = classes_map.get(cs.class_id)
        s = subjects_map.get(cs.subject_id)
        if not c or not s or not s.teacher_id:
            continue
        t = teachers_map.get(s.teacher_id)
        if not t:
            continue

        for r in req.rooms:
            # Room capacity constraint
            if r.capacity < c.student_strength:
                continue
            # Laboratory allocation constraint
            if s.requires_lab and r.room_type != "Laboratory":
                continue
            # Multimedia room allocation constraint
            if s.requires_multimedia and not r.has_multimedia:
                continue

            for ts in req.time_slots:
                # Teacher availability constraint
                if not is_teacher_available(t, ts):
                    continue
                var_name = f"x_c{c.id}_s{s.id}_r{r.id}_t{ts.id}"
                x[(c.id, s.id, r.id, ts.id)] = model.NewBoolVar(var_name)

    if not x:
        raise HTTPException(
            status_code=422,
            detail="No valid assignments possible. Check room capacities, lab/multimedia requirements, and teacher availability.",
        )

    # 1. Subject Credit Hour Constraints: each (class, subject) meets exact credit_hours per week
    for cs in req.class_subjects:
        s = subjects_map.get(cs.subject_id)
        if not s or not s.teacher_id:
            continue
        relevant_vars = [
            var for (cid, sid, rid, tid), var in x.items() if cid == cs.class_id and sid == cs.subject_id
        ]
        if len(relevant_vars) < s.credit_hours:
            raise HTTPException(
                status_code=422,
                detail=f"Insufficient valid slots/rooms for {s.code} ({s.name}) in class {cs.class_id}.",
            )
        model.Add(sum(relevant_vars) == s.credit_hours)

    # 2. Class Conflict Prevention: at most 1 subject per class per time slot
    for c in req.classes:
        for ts in req.time_slots:
            class_slot_vars = [
                var for (cid, sid, rid, tid), var in x.items() if cid == c.id and tid == ts.id
            ]
            if class_slot_vars:
                model.Add(sum(class_slot_vars) <= 1)

    # 3. Classroom Conflict Prevention: at most 1 class per room per time slot
    for r in req.rooms:
        for ts in req.time_slots:
            room_slot_vars = [
                var for (cid, sid, rid, tid), var in x.items() if rid == r.id and tid == ts.id
            ]
            if room_slot_vars:
                model.Add(sum(room_slot_vars) <= 1)

    # 4. Teacher Conflict Prevention: at most 1 class per teacher per time slot
    for t in req.teachers:
        for ts in req.time_slots:
            teacher_slot_vars = [
                var
                for (cid, sid, rid, tid), var in x.items()
                if tid == ts.id and subjects_map[sid].teacher_id == t.id
            ]
            if teacher_slot_vars:
                model.Add(sum(teacher_slot_vars) <= 1)

    # Solve
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 15.0
    status = solver.Solve(model)

    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return {
            "status": "infeasible",
            "message": "Could not find a conflict-free timetable with the current constraints.",
            "schedule": [],
        }

    schedule = []
    for (cid, sid, rid, tid), var in x.items():
        if solver.Value(var) == 1:
            schedule.append(
                {
                    "class_id": cid,
                    "subject_id": sid,
                    "teacher_id": subjects_map[sid].teacher_id,
                    "room_id": rid,
                    "time_slot_id": tid,
                }
            )

    return {
        "status": "success",
        "message": "Optimal timetable generated.",
        "schedule": schedule,
    }
