require('dotenv').config({ path: '../.env' });
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

const app = express();
const cors = require('cors');
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads', 'resumes');
fs.mkdirSync(uploadsDir, { recursive: true });
// ensure jobfiles uploads path
const jobFilesDir = path.join(__dirname, 'uploads', 'jobfiles');
fs.mkdirSync(jobFilesDir, { recursive: true });

// serve uploaded job files when stored locally
app.use('/uploads/jobfiles', express.static(jobFilesDir));

// Student routes
app.use('/api/students', require('./Routes/student'));
// Recruiter routes
app.use('/api/recruiters', require('./Routes/recruiter'));
// University TPO routes
app.use('/api/tpos', require('./Routes/tpo'));
// Job routes
app.use('/api/jobs', require('./Routes/job'));
// Application routes
app.use('/api/applications', require('./Routes/application'));
// Matching routes
app.use('/api/matching', require('./Routes/matching'));
// Basic route
app.get('/', (req, res) => {
  res.send('Smart Recruiting Platform API');
});
app.use((req, res) => {
  res.status(404).send('Not Found');
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {})
  .then(() => {
    console.log('✅ MongoDB connected');

    // Start server after DB connection
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err);
  });

