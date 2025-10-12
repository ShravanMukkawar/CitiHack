const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const FASTAPI_URL = 'http://127.0.0.1:8001'; // FastAPI server for job analysis

async function analyzeJob(filePath = null, jobTitle = null, companyName = null, jobDescription = null) {
  try {
    const formData = new FormData();
    
    // Handle file upload or text data
    if (filePath && fs.existsSync(filePath)) {
      // Ensure the filename ends with .pdf for the FastAPI server
      const originalName = path.basename(filePath);
      const pdfName = originalName.toLowerCase().endsWith('.pdf') ? originalName : `${originalName}.pdf`;
      
      formData.append('job_file', fs.createReadStream(filePath), {
        filename: pdfName,
        contentType: 'application/pdf'
      });
    } else if (jobTitle && jobDescription) {
      formData.append('job_title', jobTitle);
      if (companyName) {
        formData.append('company_name', companyName);
      }
      formData.append('job_description', jobDescription);
    } else {
      throw new Error('Either provide a file path or job title and description');
    }

    console.log('Sending job analysis request to:', `${FASTAPI_URL}/analyze-job-description`);
    console.log('FormData keys:', Object.keys(formData.getHeaders()));
    
    const response = await axios.post(`${FASTAPI_URL}/analyze-job-description`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      timeout: 30000, // 30 second timeout
    });

    const analysisData = response.data;
    console.log('Job analysis data received:', {
      fileHash: analysisData.file_hash,
      fileName: analysisData.file_name,
      skillsCount: analysisData.skills?.total_skills_found || 0,
      interestsCount: analysisData.interests?.technical_interests?.length || 0
    });
    
    // Transform the data to match our MongoDB schema
    return {
      fileHash: analysisData.file_hash,
      skills: {
        totalSkillsFound: analysisData.skills.total_skills_found,
        skillsByCategory: new Map(
          Object.entries(analysisData.skills.skills_by_category || {}).map(([category, skills]) => [
            category,
            skills.map(skill => ({
              name: skill.name,
              category: skill.category,
              confidence: skill.confidence,
              context: skill.context,
              level: skill.level,
              aliases: skill.aliases || [],
              related_skills: skill.related_skills || []
            }))
          ])
        ),
        allSkills: analysisData.skills.all_skills,
        skillDensity: analysisData.skills.skill_density,
        extractedAt: new Date(analysisData.skills.extracted_at)
      },
      interests: {
        technicalInterests: analysisData.interests.technical_interests.map(ti => ({
          name: ti.name,
          category: ti.category,
          confidence: ti.confidence,
          evidence: ti.evidence,
          depthLevel: ti.depth_level
        })),
        domainInterests: analysisData.interests.domain_interests.map(di => ({
          name: di.name,
          industry: di.industry,
          confidence: di.confidence,
          evidence: di.evidence,
          projectCount: di.project_count
        })),
        projectAnalysis: analysisData.interests.project_analysis.map(pa => ({
          name: pa.name,
          description: pa.description,
          technologies: pa.technologies,
          domain: pa.domain,
          complexityScore: pa.complexity_score,
          innovationScore: pa.innovation_score,
          isPersonalProject: pa.is_personal_project,
          githubUrl: pa.github_url
        }))
      },
      analyzedAt: new Date()
    };
  } catch (error) {
    console.error('Error analyzing job:', error);
    throw new Error(`Job analysis failed: ${error.message}`);
  }
}

async function updateJobSkillsInMongo(jobId, filePath = null, jobTitle = null, companyName = null, jobDescription = null) {
  try {
    const formData = new FormData();
    formData.append('job_id', jobId);
    
    // Handle file upload or text data
    if (filePath && fs.existsSync(filePath)) {
      formData.append('job_file', fs.createReadStream(filePath));
    }
    
    if (jobTitle) {
      formData.append('job_title', jobTitle);
    }
    
    if (companyName) {
      formData.append('company_name', companyName);
    }
    
    if (jobDescription) {
      formData.append('job_description', jobDescription);
    }

    const response = await axios.post(`${FASTAPI_URL}/update-job-skills`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
    });

    console.log('Job skills update response:', response.data);
    return response.data;
    
  } catch (error) {
    console.error('Error updating job skills in MongoDB:', error);
    throw new Error(`Job skills update failed: ${error.message}`);
  }
}

async function syncJobAnalysisToMongo(jobId, fileHash) {
  try {
    const response = await axios.post(`${FASTAPI_URL}/sync-job-to-mongo/${jobId}`, null, {
      params: { file_hash: fileHash }
    });

    console.log('Job analysis sync response:', response.data);
    return response.data;
    
  } catch (error) {
    console.error('Error syncing job analysis to MongoDB:', error);
    throw new Error(`Job analysis sync failed: ${error.message}`);
  }
}

module.exports = {
  analyzeJob,
  updateJobSkillsInMongo,
  syncJobAnalysisToMongo
};
