// Simple test script to verify the TPO endpoints
const axios = require('axios');

const BASE_URL = 'http://localhost:8000/api';
const TPO_UID = 'tpo_test_uid'; // From our seed data

async function testEndpoints() {
  try {
    console.log('Testing TPO endpoints...\n');
    
    // Test 1: Get verification requests (unverified students)
    console.log('1. Testing verification requests endpoint:');
    try {
      const verificationResponse = await axios.get(`${BASE_URL}/tpos/${TPO_UID}/verification-requests`);
      console.log(`✅ Found ${verificationResponse.data.length} unverified students`);
      if (verificationResponse.data.length > 0) {
        console.log(`   First student: ${verificationResponse.data[0].name || 'No name'} - Verified: ${verificationResponse.data[0].verified}`);
      }
    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    }
    
    // Test 2: Get all students
    console.log('\n2. Testing all students endpoint:');
    try {
      const allStudentsResponse = await axios.get(`${BASE_URL}/tpos/${TPO_UID}/all-students`);
      console.log(`✅ Found ${allStudentsResponse.data.length} total students`);
      if (allStudentsResponse.data.length > 0) {
        const verified = allStudentsResponse.data.filter(s => s.verified).length;
        const unverified = allStudentsResponse.data.filter(s => !s.verified).length;
        console.log(`   Verified: ${verified}, Unverified: ${unverified}`);
      }
    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    }
    
    // Test 3: Get placement stats
    console.log('\n3. Testing placement stats endpoint:');
    try {
      const statsResponse = await axios.get(`${BASE_URL}/tpos/${TPO_UID}/placement-stats`);
      console.log(`✅ Placement stats retrieved`);
      console.log(`   Total students: ${statsResponse.data.stats?.totalStudents || 0}`);
      console.log(`   Placed students: ${statsResponse.data.stats?.placedStudents || 0}`);
    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    }
    
    // Test 4: Get student placement data
    console.log('\n4. Testing student placement data endpoint:');
    try {
      const placementResponse = await axios.get(`${BASE_URL}/tpos/${TPO_UID}/student-placement-data`);
      console.log(`✅ Found ${placementResponse.data.length} students for placement tracking`);
    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    }
    
  } catch (error) {
    console.error('General error:', error.message);
  }
}

// Run the test
testEndpoints();
