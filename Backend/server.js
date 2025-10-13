require('dotenv').config({ path: '../.env' });
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const cors = require('cors');

const app = express();

// -------------------- Middleware --------------------
app.use(
  cors({
    origin: 'https://citi-hack-nu.vercel.app',
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan('dev'));

// -------------------- Routes --------------------
app.get('/', (req, res) => res.send('Smart Recruiting Platform API is running!'));

app.use('/api/students', require('./Routes/student'));
app.use('/api/recruiters', require('./Routes/recruiter'));
app.use('/api/tpos', require('./Routes/tpo'));
app.use('/api/jobs', require('./Routes/job'));
app.use('/api/applications', require('./Routes/application'));
app.use('/api/matching', require('./Routes/matching'));

// Handle 404
app.use((req, res) => res.status(404).send('Not Found'));

// -------------------- MongoDB Connection --------------------
let conn = null;
async function connectDB() {
  if (conn) return conn;
  conn = mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  await conn;
  console.log('✅ MongoDB connected');
  return conn;
}

// -------------------- Export for Vercel --------------------
module.exports = async (req, res) => {
  await connectDB();
  return app(req, res);
};
