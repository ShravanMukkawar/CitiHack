import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  BarChart,
  LineChart,
  Users,
  GraduationCap,
  BookOpen,
  Star,
  Code,
  GitBranch,
  Award,
  Link as LinkIcon
} from 'lucide-react';

const RecruitmentAnalysis = () => {
  const { jobId } = useParams();
  const [applications, setApplications] = useState([]);
  const [jobDetails, setJobDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch job applications
        const appResponse = await fetch(`http://localhost:8000/api/applications/job/${jobId}`);
        const appData = await appResponse.json();
        
        // Fetch job details
        const jobResponse = await fetch(`http://localhost:8000/api/jobs/${jobId}`);
        const jobData = await jobResponse.json();
        
        setApplications(appData);
        setJobDetails(jobData);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [jobId]);

  // Calculate analytics
  const analytics = {
    totalCandidates: applications.length,
    highMatchCandidates: applications.filter(app => 
      app.student?.resumeAnalysis?.skills?.skillDensity > 0.7
    ).length,
    averageCGPA: (
      applications.reduce((acc, app) => acc + (app.student?.cgpa || 0), 0) / 
      applications.length || 0
    ).toFixed(2),
    totalShortlisted: applications.filter(
      app => app.status === 'shortlisted' || app.status === 'accepted'
    ).length,
    skillDistribution: applications.reduce((acc, app) => {
      if (app.student?.resumeAnalysis?.skills?.skillsByCategory) {
        Object.entries(app.student.resumeAnalysis.skills.skillsByCategory).forEach(([category, skills]) => {
          skills.forEach(skill => {
            if (skill.confidence > 0.7) {
              acc[skill.name] = (acc[skill.name] || 0) + 1;
            }
          });
        });
      }
      return acc;
    }, {}),
    universityDistribution: applications.reduce((acc, app) => {
      const uni = app.student?.university;
      if (uni) acc[uni] = (acc[uni] || 0) + 1;
      return acc;
    }, {})
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Recruitment Analysis: {jobDetails?.title}
        </h1>
        <p className="text-gray-600">
          Analyzing {applications.length} applications
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3 mb-3">
            <Users className="w-5 h-5 text-blue-600" />
            <h3 className="font-medium text-gray-900">Total Candidates</h3>
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {analytics.totalCandidates}
          </div>
        </div>

        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3 mb-3">
            <Star className="w-5 h-5 text-green-600" />
            <h3 className="font-medium text-gray-900">High Match</h3>
          </div>
          <div className="text-2xl font-bold text-green-600">
            {analytics.highMatchCandidates}
          </div>
        </div>

        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3 mb-3">
            <Award className="w-5 h-5 text-purple-600" />
            <h3 className="font-medium text-gray-900">Average CGPA</h3>
          </div>
          <div className="text-2xl font-bold text-purple-600">
            {analytics.averageCGPA}
          </div>
        </div>

        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3 mb-3">
            <LinkIcon className="w-5 h-5 text-orange-600" />
            <h3 className="font-medium text-gray-900">Shortlisted</h3>
          </div>
          <div className="text-2xl font-bold text-orange-600">
            {analytics.totalShortlisted}
          </div>
        </div>
      </div>

      {/* Detailed Analysis */}
      <div className="grid grid-cols-2 gap-6">
        {/* Top Skills */}
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Top Skills Among Candidates
          </h3>
          <div className="space-y-3">
            {Object.entries(analytics.skillDistribution)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 8)
              .map(([skill, count]) => (
                <div key={skill} className="flex items-center">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{skill}</div>
                    <div className="h-2 bg-blue-100 rounded-full mt-1">
                      <div 
                        className="h-2 bg-blue-600 rounded-full" 
                        style={{ 
                          width: `${(count / analytics.totalCandidates * 100).toFixed(1)}%`
                        }}
                      />
                    </div>
                  </div>
                  <span className="ml-4 text-sm text-gray-600">
                    {((count / analytics.totalCandidates) * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
          </div>
        </div>

        {/* University Distribution */}
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Applicants by University
          </h3>
          <div className="space-y-3">
            {Object.entries(analytics.universityDistribution)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 8)
              .map(([university, count]) => (
                <div key={university} className="flex items-center">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {university}
                    </div>
                    <div className="h-2 bg-purple-100 rounded-full mt-1">
                      <div 
                        className="h-2 bg-purple-600 rounded-full" 
                        style={{ 
                          width: `${(count / analytics.totalCandidates * 100).toFixed(1)}%`
                        }}
                      />
                    </div>
                  </div>
                  <span className="ml-4 text-sm text-gray-600">
                    {count} students
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecruitmentAnalysis;