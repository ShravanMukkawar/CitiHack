const mongoose = require('mongoose');
const Student = require('./Models/student');
const Application = require('./Models/application');
const Job = require('./Models/job');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/citihack', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const sampleStudents = [
  {
    firebaseUid: 'student1_uid',
    email: 'rahul.sharma@university.edu',
    name: 'Rahul Sharma',
    branch: 'CSE',
    year: 2024,
    cgpa: 8.5,
    university: 'ABC University',
    verified: true,
    placementStatus: 'Placed',
    placedAt: new Date('2024-09-15'),
    placedCompany: 'Google',
    placedPackage: '₹25 LPA',
    placedPosition: 'Software Engineer'
  },
  {
    firebaseUid: 'student2_uid',
    email: 'priya.patel@university.edu',
    name: 'Priya Patel',
    branch: 'ECE',
    year: 2024,
    cgpa: 8.2,
    university: 'ABC University',
    verified: true,
    placementStatus: 'In Process',
  },
  {
    firebaseUid: 'student3_uid',
    email: 'amit.singh@university.edu',
    name: 'Amit Singh',
    branch: 'CSE',
    year: 2024,
    cgpa: 7.8,
    university: 'ABC University',
    verified: true,
    placementStatus: 'Placed',
    placedAt: new Date('2024-08-20'),
    placedCompany: 'Microsoft',
    placedPackage: '₹22 LPA',
    placedPosition: 'Software Developer'
  },
  {
    firebaseUid: 'student4_uid',
    email: 'sneha.gupta@university.edu',
    name: 'Sneha Gupta',
    branch: 'IT',
    year: 2024,
    cgpa: 9.1,
    university: 'ABC University',
    verified: true,
    placementStatus: 'Placed',
    placedAt: new Date('2024-10-01'),
    placedCompany: 'Amazon',
    placedPackage: '₹28 LPA',
    placedPosition: 'Software Engineer II'
  },
  {
    firebaseUid: 'student5_uid',
    email: 'vikram.yadav@university.edu',
    name: 'Vikram Yadav',
    branch: 'MECH',
    year: 2024,
    cgpa: 7.5,
    university: 'ABC University',
    verified: true,
    placementStatus: 'Not Placed',
  },
  {
    firebaseUid: 'student6_uid',
    email: 'anita.sharma@university.edu',
    name: 'Anita Sharma',
    branch: 'CIVIL',
    year: 2024,
    cgpa: 8.0,
    university: 'ABC University',
    verified: true,
    placementStatus: 'In Process',
  },
  {
    firebaseUid: 'student7_uid',
    email: 'rohit.kumar@university.edu',
    name: 'Rohit Kumar',
    branch: 'CSE',
    year: 2025,
    cgpa: 8.7,
    university: 'ABC University',
    verified: true,
    placementStatus: 'Placed',
    placedAt: new Date('2024-09-30'),
    placedCompany: 'Meta',
    placedPackage: '₹30 LPA',
    placedPosition: 'Frontend Engineer'
  },
  {
    firebaseUid: 'student8_uid',
    email: 'kavya.nair@university.edu',
    name: 'Kavya Nair',
    branch: 'ECE',
    year: 2025,
    cgpa: 8.3,
    university: 'ABC University',
    verified: false,
    pendingVerification: true,
    verificationRequestedAt: new Date(),
    placementStatus: 'Not Placed',
  },
  {
    firebaseUid: 'student9_uid',
    email: 'arjun.reddy@university.edu',
    name: 'Arjun Reddy',
    branch: 'IT',
    year: 2025,
    cgpa: 7.9,
    university: 'ABC University',
    verified: true,
    placementStatus: 'In Process',
  },
  {
    firebaseUid: 'student10_uid',
    email: 'pooja.agarwal@university.edu',
    name: 'Pooja Agarwal',
    branch: 'CSE',
    year: 2025,
    cgpa: 8.8,
    university: 'ABC University',
    verified: false,
    pendingVerification: true,
    verificationRequestedAt: new Date(),
    placementStatus: 'Not Placed',
  },
];

async function seedDatabase() {
  try {
    // Clear existing students for ABC University
    await Student.deleteMany({ university: 'ABC University' });
    console.log('Cleared existing student data for ABC University');

    // Insert new sample data
    const insertedStudents = await Student.insertMany(sampleStudents);
    console.log(`Inserted ${insertedStudents.length} sample students`);

    // Create some sample applications (you'll need to have jobs first)
    const students = await Student.find({ university: 'ABC University' });
    for (let i = 0; i < 5; i++) {
      const student = students[i];
      if (student) {
        // Create mock applications (assuming we have some jobs)
        const applicationCount = Math.floor(Math.random() * 5) + 1;
        for (let j = 0; j < applicationCount; j++) {
          // We'll just add the count to the student record for now
          student.applied = applicationCount;
          student.shortlisted = Math.floor(applicationCount / 2);
          await student.save();
        }
      }
    }

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();
