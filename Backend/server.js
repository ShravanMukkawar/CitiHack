require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 8000;

console.log(process.env.PORT)
console.log(process.env.MONGO_URI)
// Middleware
app.use(express.json());
app.use(morgan('dev'));

// Basic route
app.get('/', (req, res) => {
  res.send('Smart Recruiting Platform API');
});
app.get('/api/students', (req, res) => {
  res.send('Smart Recruiting Platform API');
});
app.get('*', (req, res) => {
  res.send('Sorry, Smart Recruiting Platform API');
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  
})
.then(() => {
  console.log('MongoDB connected');
  // Start server only after DB connection
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
})
.catch((err) => {
  console.error('MongoDB connection error:', err);
});
