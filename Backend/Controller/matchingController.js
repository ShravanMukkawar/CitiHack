const Student = require('../Models/student');
const Job = require('../Models/job');
const JobMatch = require('../Models/jobMatch');
const fs = require('fs').promises;
const path = require('path');
const pineconeService = require('../utils/pineconeService');
const embeddingService = require('../utils/embeddingService');

// Initialize services
(async () => {
  await pineconeService.initialize();
  embeddingService.initialize();
})();

// Helper function to calculate similarity between two strings
function calculateStringSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 1.0;
  
  // Check if one string contains the other
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  
  // Calculate Jaccard similarity based on words
  const words1 = new Set(s1.split(/\s+/));
  const words2 = new Set(s2.split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

// Helper function to load analysis data
async function loadAnalysisData(dataType, fileHash) {
  try {
    const analysisPath = path.join(__dirname, '../../analysis_data');
    let filePath;
    
    if (dataType === 'student_skills') {
      filePath = path.join(analysisPath, 'student_data', `${fileHash}_resume_skills.json`);
    } else if (dataType === 'student_interests') {
      filePath = path.join(analysisPath, 'student_data', `${fileHash}_resume_interests.json`);
    } else if (dataType === 'job_skills') {
      filePath = path.join(analysisPath, 'job_data', `${fileHash}_job_skills.json`);
    } else if (dataType === 'job_interests') {
      filePath = path.join(analysisPath, 'job_data', `${fileHash}_job_interests.json`);
    }
    
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error loading ${dataType} for hash ${fileHash}:`, error.message);
    return null;
  }
}

// Calculate embeddings score using Pinecone or fallback to text similarity
async function calculateEmbeddingsScore(studentId, jobId, studentSkillsData, studentInterestsData, jobSkillsData, jobInterestsData) {
  try {
    // Try Pinecone first if available
    if (pineconeService.initialized) {
      console.log('Using Pinecone for embeddings scoring');
      
      // Try to get existing similarity score from Pinecone
      let score = await pineconeService.calculateSimilarityScore(studentId, jobId);
      
      if (score > 0) {
        console.log('Found existing embeddings score from Pinecone:', score);
        return score;
      }
      
      // Generate embeddings if they don't exist
      console.log('Generating new embeddings for Pinecone');
      
      const studentText = extractTextForEmbedding(studentSkillsData, studentInterestsData);
      const jobText = extractTextForEmbedding(jobSkillsData, jobInterestsData);
      
      if (studentText && jobText && embeddingService.initialized) {
        // Generate embeddings using OpenAI
        const studentEmbedding = await embeddingService.generateEmbedding(studentText);
        const jobEmbedding = await embeddingService.generateEmbedding(jobText);
        
        if (studentEmbedding && jobEmbedding) {
          // Store embeddings in Pinecone
          await pineconeService.storeStudentEmbedding(studentId, studentEmbedding, {
            dataType: 'analysis_combined'
          });
          
          await pineconeService.storeJobEmbedding(jobId, jobEmbedding, {
            dataType: 'analysis_combined'
          });
          
          // Calculate similarity score
          score = await pineconeService.calculateSimilarityScore(studentId, jobId);
          
          if (score > 0) {
            console.log('Generated new embeddings score with Pinecone:', score);
            return score;
          }
        }
      }
    }
    
    // Fallback to local text similarity calculation
    console.log('Using local text similarity for embeddings scoring');
    return await calculateLocalEmbeddingsScore(studentSkillsData, studentInterestsData, jobSkillsData, jobInterestsData);
    
  } catch (error) {
    console.error('Error calculating embeddings score:', error);
    // Fallback to local calculation on error
    return await calculateLocalEmbeddingsScore(studentSkillsData, studentInterestsData, jobSkillsData, jobInterestsData);
  }
}

// Fallback local embeddings calculation
async function calculateLocalEmbeddingsScore(studentSkillsData, studentInterestsData, jobSkillsData, jobInterestsData) {
  try {
    // Extract text content from both student and job data
    const studentText = extractTextForEmbedding(studentSkillsData, studentInterestsData);
    const jobText = extractTextForEmbedding(jobSkillsData, jobInterestsData);
    
    if (!studentText || !jobText) {
      return 0;
    }
    
    // Simple text similarity calculation
    const studentWords = new Set(studentText.toLowerCase().split(/\s+/));
    const jobWords = new Set(jobText.toLowerCase().split(/\s+/));
    
    // Calculate Jaccard similarity
    const intersection = new Set([...studentWords].filter(x => jobWords.has(x)));
    const union = new Set([...studentWords, ...jobWords]);
    
    const jaccardSimilarity = intersection.size / union.size;
    
    // Calculate cosine-like similarity using word frequency
    const studentWordCount = {};
    const jobWordCount = {};
    
    studentText.toLowerCase().split(/\s+/).forEach(word => {
      studentWordCount[word] = (studentWordCount[word] || 0) + 1;
    });
    
    jobText.toLowerCase().split(/\s+/).forEach(word => {
      jobWordCount[word] = (jobWordCount[word] || 0) + 1;
    });
    
    // Calculate dot product and magnitudes
    let dotProduct = 0;
    let studentMagnitude = 0;
    let jobMagnitude = 0;
    
    const allWords = new Set([...Object.keys(studentWordCount), ...Object.keys(jobWordCount)]);
    
    for (const word of allWords) {
      const studentFreq = studentWordCount[word] || 0;
      const jobFreq = jobWordCount[word] || 0;
      
      dotProduct += studentFreq * jobFreq;
      studentMagnitude += studentFreq * studentFreq;
      jobMagnitude += jobFreq * jobFreq;
    }
    
    const cosineSimilarity = studentMagnitude && jobMagnitude ? 
      dotProduct / (Math.sqrt(studentMagnitude) * Math.sqrt(jobMagnitude)) : 0;
    
    // Combine Jaccard and Cosine similarities with enhanced weighting
    const finalScore = (jaccardSimilarity * 0.3 + cosineSimilarity * 0.7) * 100;
    
    return Math.min(finalScore, 100);
    
  } catch (error) {
    console.error('Error calculating local embeddings score:', error);
    return 0;
  }
}

// Helper function to extract text from analysis data for embeddings
function extractTextForEmbedding(skillsData, interestsData) {
  const textParts = [];
  
  // Extract skills
  if (skillsData?.skills?.skills_by_category) {
    Object.values(skillsData.skills.skills_by_category).forEach(category => {
      if (Array.isArray(category)) {
        category.forEach(skill => {
          // Include skill name, level, and context
          textParts.push(skill.name);
          if (skill.level) textParts.push(skill.level);
          if (skill.context) textParts.push(skill.context);
        });
      }
    });
  }
  
  // Extract interests
  if (interestsData?.interests?.technical_interests) {
    interestsData.interests.technical_interests.forEach(interest => {
      textParts.push(interest.name);
      if (interest.category) textParts.push(interest.category);
      if (interest.depth_level || interest.depthLevel) {
        textParts.push(interest.depth_level || interest.depthLevel);
      }
    });
  }
  
  if (interestsData?.interests?.domain_interests) {
    interestsData.interests.domain_interests.forEach(interest => {
      textParts.push(interest.name);
      if (interest.category) textParts.push(interest.category);
      if (interest.depth_level || interest.depthLevel) {
        textParts.push(interest.depth_level || interest.depthLevel);
      }
    });
  }
  
  return textParts.join(' ');
}

// Calculate skills matching score
async function calculateSkillsScore(studentData, jobData) {
  if (!studentData || !jobData) return { score: 0, matches: [], details: [] };
  
  const studentSkills = [];
  const jobSkills = [];
  
  // Extract student skills
  if (studentData.skills && studentData.skills.skills_by_category) {
    Object.values(studentData.skills.skills_by_category).forEach(category => {
      if (Array.isArray(category)) {
        category.forEach(skill => {
          studentSkills.push({
            name: skill.name,
            confidence: skill.confidence || 0.5,
            level: skill.level || 'basic'
          });
        });
      }
    });
  }
  
  // Extract job skills
  if (jobData.skills && jobData.skills.skills_by_category) {
    Object.values(jobData.skills.skills_by_category).forEach(category => {
      if (Array.isArray(category)) {
        category.forEach(skill => {
          jobSkills.push({
            name: skill.name,
            confidence: skill.confidence || 0.5,
            level: skill.level || 'basic'
          });
        });
      }
    });
  }
  
  const matches = [];
  const details = [];
  let totalScore = 0;
  
  // Calculate matches
  for (const jobSkill of jobSkills) {
    let bestMatch = null;
    let bestSimilarity = 0;
    
    for (const studentSkill of studentSkills) {
      const similarity = calculateStringSimilarity(jobSkill.name, studentSkill.name);
      if (similarity > bestSimilarity && similarity > 0.3) {
        bestSimilarity = similarity;
        bestMatch = studentSkill;
      }
    }
    
    if (bestMatch) {
      const matchScore = bestSimilarity * bestMatch.confidence * jobSkill.confidence;
      matches.push({
        jobSkill: jobSkill.name,
        studentSkill: bestMatch.name,
        similarity: bestSimilarity,
        score: matchScore
      });
      details.push({
        skill: jobSkill.name,
        matched: true,
        matchedWith: bestMatch.name,
        score: matchScore,
        similarity: bestSimilarity
      });
      totalScore += matchScore;
    } else {
      details.push({
        skill: jobSkill.name,
        matched: false,
        score: 0
      });
    }
  }
  
  // Normalize score based on job requirements
  const maxPossibleScore = jobSkills.length;
  const normalizedScore = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;
  
  return {
    score: Math.min(normalizedScore, 100),
    matches: matches.map(m => m.jobSkill),
    details,
    matchCount: matches.length,
    totalJobSkills: jobSkills.length
  };
}

// Calculate interests matching score
async function calculateInterestsScore(studentData, jobData) {
  if (!studentData || !jobData) return { score: 0, matches: [], details: [] };
  
  const studentInterests = [];
  const jobInterests = [];
  
  // Extract student interests
  if (studentData.interests) {
    if (studentData.interests.technical_interests) {
      studentInterests.push(...studentData.interests.technical_interests);
    }
    if (studentData.interests.domain_interests) {
      studentInterests.push(...studentData.interests.domain_interests);
    }
  }
  
  // Extract job interests
  if (jobData.interests) {
    if (jobData.interests.technical_interests) {
      jobInterests.push(...jobData.interests.technical_interests);
    }
    if (jobData.interests.domain_interests) {
      jobInterests.push(...jobData.interests.domain_interests);
    }
  }
  
  const matches = [];
  const details = [];
  let totalScore = 0;
  
  // Calculate matches
  for (const jobInterest of jobInterests) {
    let bestMatch = null;
    let bestSimilarity = 0;
    
    for (const studentInterest of studentInterests) {
      const similarity = calculateStringSimilarity(jobInterest.name, studentInterest.name);
      if (similarity > bestSimilarity && similarity > 0.3) {
        bestSimilarity = similarity;
        bestMatch = studentInterest;
      }
    }
    
    if (bestMatch) {
      const matchScore = bestSimilarity * bestMatch.confidence * jobInterest.confidence;
      matches.push({
        jobInterest: jobInterest.name,
        studentInterest: bestMatch.name,
        similarity: bestSimilarity,
        score: matchScore
      });
      details.push({
        interest: jobInterest.name,
        matched: true,
        matchedWith: bestMatch.name,
        score: matchScore,
        similarity: bestSimilarity
      });
      totalScore += matchScore;
    } else {
      details.push({
        interest: jobInterest.name,
        matched: false,
        score: 0
      });
    }
  }
  
  // Normalize score based on job requirements
  const maxPossibleScore = jobInterests.length;
  const normalizedScore = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;
  
  return {
    score: Math.min(normalizedScore, 100),
    matches: matches.map(m => m.jobInterest),
    details,
    matchCount: matches.length,
    totalJobInterests: jobInterests.length
  };
}

// Main function to calculate job matching score for a student
exports.calculateJobMatchingScore = async (req, res) => {
  try {
    const { studentId, jobId } = req.params;
    
    // Validate input
    if (!studentId || !jobId) {
      return res.status(400).json({ error: 'Student ID and Job ID are required' });
    }
    
    // Find student and job
    const student = await Student.findById(studentId);
    const job = await Job.findById(jobId).populate('recruiter');
    
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Get file hashes for analysis data with fallbacks
    let studentHash = student.resumeAnalysis?.fileHash || student.resumeFileHash;
    let jobHash = job.jobDescriptionFileHash;
    
    if (!studentHash) {
      // Try to find analysis data from existing files
      try {
        const analysisPath = path.join(__dirname, '../../analysis_data/student_data');
        const fsSync = require('fs');
        const files = fsSync.readdirSync(analysisPath);
        const skillFiles = files.filter(f => f.endsWith('_resume_skills.json'));
        
        if (skillFiles.length > 0) {
          studentHash = skillFiles[0].split('_')[0];
          console.log('Using fallback student hash:', studentHash);
        }
      } catch (error) {
        console.error('Error finding fallback student data:', error);
      }
      
      if (!studentHash) {
        return res.status(400).json({ 
          error: 'Student resume not analyzed yet',
          details: 'Resume analysis data is missing. Please ensure the resume has been uploaded and processed.'
        });
      }
    }
    
    if (!jobHash) {
      // Try to find job analysis data from existing files
      try {
        const analysisPath = path.join(__dirname, '../../analysis_data/job_data');
        const fsSync = require('fs');
        const files = fsSync.readdirSync(analysisPath);
        const jobFiles = files.filter(f => f.endsWith('_job_skills.json'));
        
        if (jobFiles.length > 0) {
          jobHash = jobFiles[0].split('_')[0];
          console.log('Using fallback job hash:', jobHash);
        }
      } catch (error) {
        console.error('Error finding fallback job data:', error);
      }
      
      if (!jobHash) {
        return res.status(400).json({ 
          error: 'Job description not analyzed yet',
          details: 'Job analysis data is missing.'
        });
      }
    }
    
    // Load analysis data
    const [studentSkillsData, studentInterestsData, jobSkillsData, jobInterestsData] = await Promise.all([
      loadAnalysisData('student_skills', studentHash),
      loadAnalysisData('student_interests', studentHash),
      loadAnalysisData('job_skills', jobHash),
      loadAnalysisData('job_interests', jobHash)
    ]);
    
    // Calculate individual scores
    const skillsResult = await calculateSkillsScore(studentSkillsData, jobSkillsData);
    const interestsResult = await calculateInterestsScore(studentInterestsData, jobInterestsData);
    const embeddingsScore = await calculateEmbeddingsScore(studentId, jobId, studentSkillsData, studentInterestsData, jobSkillsData, jobInterestsData);
    
    // Calculate weighted total score
    const weights = {
      skills: 0.5,        // 50%
      interests: 0.15,    // 15% 
      embeddings: 0.35    // 35%
    };
    
    const totalScore = (
      skillsResult.score * weights.skills +
      interestsResult.score * weights.interests +
      embeddingsScore * weights.embeddings
    );
    
    // Prepare response
    const matchingResult = {
      studentId,
      jobId,
      student: {
        name: student.name,
        email: student.email,
        branch: student.branch
      },
      job: {
        title: job.title,
        company: job.recruiter?.companyName || 'Unknown',
        location: job.location
      },
      scores: {
        total: Math.round(totalScore * 100) / 100,
        skills: Math.round(skillsResult.score * 100) / 100,
        interests: Math.round(interestsResult.score * 100) / 100,
        embeddings: Math.round(embeddingsScore * 100) / 100
      },
      details: {
        skills: skillsResult.details,
        interests: interestsResult.details,
        summary: {
          skillsMatched: skillsResult.matchCount,
          totalSkillsRequired: skillsResult.totalJobSkills,
          interestsMatched: interestsResult.matchCount,
          totalInterestsRequired: interestsResult.totalJobInterests
        }
      },
      weights,
      timestamp: new Date()
    };
    
    // Save complete job match record
    try {
      await JobMatch.findOneAndUpdate(
        { student: studentId, job: jobId },
        {
          totalScore: totalScore,
          skillsScore: skillsResult.score,
          interestsScore: interestsResult.score,
          embeddingsScore: embeddingsScore,
          
          skillMatches: skillsResult.details.filter(d => d.matched).map(d => ({
            jobSkill: d.skill,
            studentSkill: d.matchedWith,
            similarity: d.similarity,
            score: d.score
          })),
          
          interestMatches: interestsResult.details.filter(d => d.matched).map(d => ({
            jobInterest: d.interest,
            studentInterest: d.matchedWith,
            similarity: d.similarity,
            score: d.score
          })),
          
          summary: {
            skillsMatched: skillsResult.matchCount,
            totalSkillsRequired: skillsResult.totalJobSkills,
            interestsMatched: interestsResult.matchCount,
            totalInterestsRequired: interestsResult.totalJobInterests
          },
          
          weights: weights,
          updatedAt: new Date()
        },
        { upsert: true, new: true }
      );
    } catch (error) {
      console.error('Error saving job match record:', error);
    }
    
    res.json({
      success: true,
      data: matchingResult
    });
    
  } catch (error) {
    console.error('Error calculating job matching score:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
};

// Get all matching scores for a student
exports.getStudentMatchingScores = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    
    res.json({
      success: true,
      data: {
        student: {
          id: student._id,
          name: student.name,
          email: student.email,
          branch: student.branch
        },
        matches: [],
        message: 'Use the calculate endpoint for individual job matching'
      }
    });
    
  } catch (error) {
    console.error('Error getting student matching scores:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
};

// Get saved matching records
exports.getSavedMatches = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const jobMatches = await JobMatch.find({ student: studentId })
      .populate({
        path: 'job',
        populate: {
          path: 'recruiter',
          select: 'companyName'
        }
      })
      .sort({ totalScore: -1 });
    
    res.json({
      success: true,
      data: {
        matches: jobMatches
      }
    });
    
  } catch (error) {
    console.error('Error getting saved matches:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
};

// Toggle bookmark for a job match
exports.toggleBookmark = async (req, res) => {
  try {
    const { studentId, jobId } = req.params;
    
    let jobMatch = await JobMatch.findOne({ student: studentId, job: jobId });
    
    if (!jobMatch) {
      jobMatch = new JobMatch({
        student: studentId,
        job: jobId,
        totalScore: 0,
        skillsScore: 0,
        interestsScore: 0,
        embeddingsScore: 0,
        isBookmarked: true
      });
    } else {
      jobMatch.isBookmarked = !jobMatch.isBookmarked;
    }
    
    jobMatch.updatedAt = new Date();
    await jobMatch.save();
    
    res.json({
      success: true,
      data: {
        isBookmarked: jobMatch.isBookmarked,
        message: jobMatch.isBookmarked ? 'Job bookmarked successfully' : 'Job bookmark removed'
      }
    });
    
  } catch (error) {
    console.error('Error toggling bookmark:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
};

// Get bookmarked jobs for a student
exports.getBookmarkedJobs = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const bookmarkedMatches = await JobMatch.find({ 
      student: studentId, 
      isBookmarked: true 
    })
    .populate({
      path: 'job',
      populate: {
        path: 'recruiter',
        select: 'companyName'
      }
    })
    .sort({ updatedAt: -1 });
    
    res.json({
      success: true,
      data: {
        bookmarkedJobs: bookmarkedMatches
      }
    });
    
  } catch (error) {
    console.error('Error getting bookmarked jobs:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
};

// Get top matching jobs for a student (leaderboard style)
exports.getTopMatches = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { limit = 10 } = req.query;
    
    const topMatches = await JobMatch.find({ student: studentId })
      .populate({
        path: 'job',
        populate: {
          path: 'recruiter',
          select: 'companyName'
        }
      })
      .sort({ totalScore: -1 })
      .limit(parseInt(limit));
    
    res.json({
      success: true,
      data: {
        topMatches
      }
    });
    
  } catch (error) {
    console.error('Error getting top matches:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
};
