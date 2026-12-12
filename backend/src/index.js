const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const departmentRoutes = require('./routes/departments');
const teacherRoutes = require('./routes/teachers');
const subjectRoutes = require('./routes/subjects');
const classRoutes = require('./routes/classes');
const roomRoutes = require('./routes/rooms');
const semesterRoutes = require('./routes/semesters');
const timeSlotRoutes = require('./routes/timeslots');
const timetableRoutes = require('./routes/timetable');
const exchangeRoutes = require('./routes/exchanges');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ai-timetable-backend', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/semesters', semesterRoutes);
app.use('/api/timeslots', timeSlotRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/exchanges', exchangeRoutes);

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
