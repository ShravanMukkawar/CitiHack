const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const FASTAPI_URL = process.env.PYTHON_PORT ? `http://127.0.0.1:${process.env.PYTHON_PORT}` : 'http://127.0.0.1:8001';

async function analyzeResume(filePath, githubUsername = null) {
  try {
    const formData = new FormData();
    formData.append('resume_file', fs.createReadStream(filePath));
    if (githubUsername) {
      formData.append('github_username', githubUsername);
    }

    const response = await axios.post(`${FASTAPI_URL}/analyze-student-resume`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
    });

    const analysisData = response.data;
    console.log('Resume analysis data received:', analysisData);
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
      githubProfile: analysisData.interests.github_profile ? {
        username: analysisData.interests.github_profile.username,
        profileUrl: analysisData.interests.github_profile.profile_url,
        repositories: analysisData.interests.github_profile.repositories,
        totalRepos: analysisData.interests.github_profile.total_repos,
        totalStars: analysisData.interests.github_profile.total_stars,
        totalForks: analysisData.interests.github_profile.total_forks,
        languages: analysisData.interests.github_profile.languages,
        topics: analysisData.interests.github_profile.topics,
        bio: analysisData.interests.github_profile.bio,
        updatedAt: new Date()
      } : null,
      analyzedAt: new Date()
    };
  } catch (error) {
    console.error('Error analyzing resume:', error);
    throw new Error(`Resume analysis failed: ${error.message}`);
  }
}

module.exports = {
  analyzeResume
};