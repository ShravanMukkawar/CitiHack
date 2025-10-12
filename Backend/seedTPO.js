const mongoose = require('mongoose');
const TPO = require('./Models/tpo');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/citihack', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const sampleTPO = {
  firebaseUid: 'tpo_test_uid', // Use this UID when logging in as TPO
  email: 'tpo@abcuniversity.edu',
  name: 'Dr. Rajesh Kumar',
  university: 'ABC University'
};

async function seedTPO() {
  try {
    // Clear existing TPO for ABC University
    await TPO.deleteMany({ university: 'ABC University' });
    console.log('Cleared existing TPO data for ABC University');

    // Insert new TPO
    const insertedTPO = await TPO.create(sampleTPO);
    console.log('Inserted sample TPO:', insertedTPO);

    console.log('TPO seeded successfully!');
    console.log('Use Firebase UID "tpo_test_uid" for testing');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding TPO:', error);
    process.exit(1);
  }
}

seedTPO();
