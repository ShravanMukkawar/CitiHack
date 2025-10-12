require('dotenv').config({ path: '../.env' });
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors({ origin: 'https://citi-hack-nu.vercel.app/', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

// Ensure uploads directories exist
// const uploadsDir = path.join('/tmp', 'uploads', 'resumes');
// fs.mkdirSync(uploadsDir, { recursive: true });

// const jobFilesDir = path.join('/tmp', 'uploads', 'jobfiles');
// fs.mkdirSync(jobFilesDir, { recursive: true });
app.get('/', (req, res) => res.send('Server is running!'));
// app.use('/uploads/jobfiles', express.static(jobFilesDir));

// Routes
app.use('/api/students', require('./Routes/student'));
app.use('/api/recruiters', require('./Routes/recruiter'));
app.use('/api/tpos', require('./Routes/tpo'));
app.use('/api/jobs', require('./Routes/job'));
app.use('/api/applications', require('./Routes/application'));
app.use('/api/matching', require('./Routes/matching'));

app.get('/', (req, res) => res.send('Smart Recruiting Platform API'));
app.use((req, res) => res.status(404).send('Not Found'));

// MongoDB connection (connect only once per function init)
let conn = null;
async function connectDB() {
  if (conn) return conn;
  conn = mongoose.connect(process.env.MONGO_URI, {});
  await conn;
  console.log('✅ MongoDB connected');
  return conn;
}

// Export for Vercel
module.exports = async (req, res) => {
  await connectDB();
  return app(req, res);
};
