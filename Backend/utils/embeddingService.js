const OpenAI = require('openai');

class EmbeddingService {
  constructor() {
    this.openai = null;
    this.initialized = false;
  }

  initialize() {
    try {
      if (!process.env.OPENAI_KEY) {
        console.log('OpenAI API key not found, embedding generation will be disabled');
        return false;
      }

      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_KEY,
      });

      this.initialized = true;
      console.log('OpenAI embedding service initialized');
      return true;
    } catch (error) {
      console.error('Error initializing OpenAI:', error);
      return false;
    }
  }

  async generateEmbedding(text) {
    if (!this.initialized) {
      console.log('OpenAI not initialized, cannot generate embedding');
      return null;
    }

    try {
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error('Error generating embedding:', error);
      return null;
    }
  }

  // Generate embedding for student profile
  async generateStudentEmbedding(studentData) {
    if (!studentData) return null;

    try {
      // Combine all student information into a text representation
      const textParts = [];

      // Basic info
      if (studentData.name) textParts.push(`Name: ${studentData.name}`);
      if (studentData.branch) textParts.push(`Branch: ${studentData.branch}`);
      if (studentData.university) textParts.push(`University: ${studentData.university}`);
      if (studentData.cgpa) textParts.push(`CGPA: ${studentData.cgpa}`);

      // Skills from analysis
      if (studentData.resumeAnalysis?.skills?.allSkills) {
        textParts.push(`Skills: ${studentData.resumeAnalysis.skills.allSkills.join(', ')}`);
      }

      // Interests from analysis
      if (studentData.resumeAnalysis?.interests?.technicalInterests) {
        const techInterests = studentData.resumeAnalysis.interests.technicalInterests.map(i => i.name);
        textParts.push(`Technical Interests: ${techInterests.join(', ')}`);
      }

      if (studentData.resumeAnalysis?.interests?.domainInterests) {
        const domainInterests = studentData.resumeAnalysis.interests.domainInterests.map(i => i.name);
        textParts.push(`Domain Interests: ${domainInterests.join(', ')}`);
      }

      // GitHub and LinkedIn info
      if (studentData.githubId) textParts.push(`GitHub: ${studentData.githubId}`);
      if (studentData.linkedInId) textParts.push(`LinkedIn: ${studentData.linkedInId}`);

      const combinedText = textParts.join('. ');
      console.log('Generating embedding for student text:', combinedText.substring(0, 200) + '...');
      
      return await this.generateEmbedding(combinedText);
    } catch (error) {
      console.error('Error generating student embedding:', error);
      return null;
    }
  }

  // Generate embedding for job description
  async generateJobEmbedding(jobData) {
    if (!jobData) return null;

    try {
      const textParts = [];

      // Basic job info
      if (jobData.title) textParts.push(`Job Title: ${jobData.title}`);
      if (jobData.description) textParts.push(`Description: ${jobData.description}`);
      if (jobData.location) textParts.push(`Location: ${jobData.location}`);
      if (jobData.employmentType) textParts.push(`Employment Type: ${jobData.employmentType}`);
      if (jobData.salaryRange) textParts.push(`Salary Range: ${jobData.salaryRange}`);

      // Skills required
      if (jobData.skillsRequired && jobData.skillsRequired.length > 0) {
        textParts.push(`Required Skills: ${jobData.skillsRequired.join(', ')}`);
      }

      // Interests/requirements
      if (jobData.interestsRequired && jobData.interestsRequired.length > 0) {
        textParts.push(`Required Interests: ${jobData.interestsRequired.join(', ')}`);
      }

      // Branch requirements
      if (jobData.eligibleBranches && jobData.eligibleBranches.length > 0) {
        textParts.push(`Eligible Branches: ${jobData.eligibleBranches.join(', ')}`);
      }

      // Company info
      if (jobData.recruiter?.companyName) {
        textParts.push(`Company: ${jobData.recruiter.companyName}`);
      }

      const combinedText = textParts.join('. ');
      console.log('Generating embedding for job text:', combinedText.substring(0, 200) + '...');
      
      return await this.generateEmbedding(combinedText);
    } catch (error) {
      console.error('Error generating job embedding:', error);
      return null;
    }
  }

  // Generate embedding from analysis files (fallback method)
  async generateEmbeddingFromAnalysisFiles(skillsData, interestsData, type = 'student') {
    try {
      const textParts = [];

      // Process skills
      if (skillsData?.skills?.skills_by_category) {
        const allSkills = [];
        Object.values(skillsData.skills.skills_by_category).forEach(category => {
          if (Array.isArray(category)) {
            category.forEach(skill => {
              allSkills.push(`${skill.name} (${skill.level || 'basic'})`);
            });
          }
        });
        if (allSkills.length > 0) {
          textParts.push(`Skills: ${allSkills.join(', ')}`);
        }
      }

      // Process interests
      if (interestsData?.interests) {
        const allInterests = [];
        
        if (interestsData.interests.technical_interests) {
          interestsData.interests.technical_interests.forEach(interest => {
            allInterests.push(`${interest.name} (${interest.depth_level || 'basic'})`);
          });
        }
        
        if (interestsData.interests.domain_interests) {
          interestsData.interests.domain_interests.forEach(interest => {
            allInterests.push(`${interest.name} (${interest.depth_level || 'basic'})`);
          });
        }
        
        if (allInterests.length > 0) {
          textParts.push(`Interests: ${allInterests.join(', ')}`);
        }
      }

      if (textParts.length === 0) {
        console.log('No data found to generate embedding');
        return null;
      }

      const combinedText = textParts.join('. ');
      console.log(`Generating ${type} embedding from analysis files:`, combinedText.substring(0, 200) + '...');
      
      return await this.generateEmbedding(combinedText);
    } catch (error) {
      console.error('Error generating embedding from analysis files:', error);
      return null;
    }
  }
}

// Create singleton instance
const embeddingService = new EmbeddingService();

module.exports = embeddingService;
