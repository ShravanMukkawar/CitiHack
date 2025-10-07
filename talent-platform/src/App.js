import React, { useState } from 'react';
import './App.css';
import { Upload, Briefcase, Users, TrendingUp, Award, CheckCircle, XCircle, Building2, GraduationCap, Sparkles, LogOut, Eye, FileText, Zap } from 'lucide-react';

const TalentPlatform = () => {
  const [userType, setUserType] = useState(null);
  const [currentView, setCurrentView] = useState('landing');
  const [postedJobs, setPostedJobs] = useState(() => {
    // Load jobs from localStorage on initial render
    const savedJobs = localStorage.getItem('postedJobs');
    return savedJobs ? JSON.parse(savedJobs) : [];
  });
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobFormData, setJobFormData] = useState({
    job_title: '',
    job_description: '',
    company_name: ''
  });
  const [availableJobs, setAvailableJobs] = useState([]);
  const [applicationResults, setApplicationResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [studentResume, setStudentResume] = useState(null);
  const [hasUploadedResume, setHasUploadedResume] = useState(false);
  const [studentInfo, setStudentInfo] = useState(null);
  const [studentSkills, setStudentSkills] = useState(null);

  const API_BASE = 'http://localhost:8000';

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleLogin = (type) => {
    setUserType(type);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    setUserType(null);
    setCurrentView('landing');
    // Don't clear postedJobs - they should persist across sessions
    setApplicationResults({});
    setStudentResume(null);
    setHasUploadedResume(false);
    setStudentInfo(null);
    setStudentSkills(null);
  };

  const handlePostJob = async () => {
    if (!jobFormData.job_title || !jobFormData.job_description || !jobFormData.company_name) {
      showNotification('Please fill in all fields', 'error');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await fetch(`${API_BASE}/analyze-job`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobFormData)
      });
      
      if (!response.ok) throw new Error('Failed to analyze job');
      
      const requirements = await response.json();
      const newJob = {
        id: Date.now(),
        ...jobFormData,
        requirements,
        applicants: []
      };
      
      setPostedJobs([...postedJobs, newJob]);
      setJobFormData({ job_title: '', job_description: '', company_name: '' });
      showNotification('Job posted successfully! AI extracted key requirements.');
    } catch (error) {
      showNotification('Error posting job: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToJob = async (jobId) => {
    if (!studentResume) {
      showNotification('Please upload your resume first', 'error');
      return;
    }
    
    setLoading(true);
    
    try {
      const job = availableJobs.find(j => j.id === jobId) || postedJobs.find(j => j.id === jobId);
      
      const formData = new FormData();
      formData.append('resume_file', studentResume);
      formData.append('job_requirements', JSON.stringify(job.requirements));
      
      const response = await fetch(`${API_BASE}/upload-resume`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) throw new Error('Failed to process resume');
      
      const result = await response.json();
      
      setApplicationResults(prev => ({
        ...prev,
        [jobId]: result
      }));
      
      const updatedJobs = postedJobs.map(j => {
        if (j.id === jobId) {
          return {
            ...j,
            applicants: [...(j.applicants || []), result]
          };
        }
        return j;
      });
      setPostedJobs(updatedJobs);
      
      showNotification(`Application submitted! Match score: ${result.match_result.match_score}%`);
    } catch (error) {
      showNotification('Error processing resume: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInitialResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('resume_file', file);
      
      const response = await fetch(`${API_BASE}/parse-resume`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) throw new Error('Failed to parse resume');
      
      const data = await response.json();
      
      setStudentResume(file);
      setStudentInfo(data.student_info);
      setStudentSkills(data.structured_skills);
      setHasUploadedResume(true);
      
      const skillCount = (data.structured_skills?.technical_skills?.length || 0) + 
                        (data.structured_skills?.tools?.length || 0);
      
      showNotification(`Resume parsed successfully! Found ${skillCount} skills and ${data.structured_skills?.projects?.length || 0} projects.`);
    } catch (error) {
      showNotification('Error parsing resume: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (userType === 'student') {
      setAvailableJobs(postedJobs);
    }
  }, [userType, postedJobs]);

  // Save jobs to localStorage whenever they change
  React.useEffect(() => {
    localStorage.setItem('postedJobs', JSON.stringify(postedJobs));
  }, [postedJobs]);

  if (currentView === 'landing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob top-0 -left-4"></div>
          <div className="absolute w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000 top-0 -right-4"></div>
          <div className="absolute w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000 bottom-0 left-20"></div>
        </div>

        <div className="relative z-10">
          <nav className="px-8 py-6 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-white">TalentAI</span>
            </div>
          </nav>

          <div className="max-w-6xl mx-auto px-8 py-20 text-center">
            <div className="inline-block px-4 py-2 bg-purple-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full mb-8">
              <span className="text-purple-300 text-sm font-medium">AI-Powered Talent Matching</span>
            </div>
            
            <h1 className="text-6xl md:text-7xl font-bold text-white mb-6 leading-tight">
              Find Your Perfect
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent"> Match</span>
            </h1>
            
            <p className="text-xl text-gray-300 mb-12 max-w-2xl mx-auto">
              Revolutionary AI-driven platform connecting exceptional talent with forward-thinking companies. Instant skill matching, intelligent screening.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center mb-20">
              <button
                onClick={() => handleLogin('company')}
                className="group px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold text-lg hover:shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-2"
              >
                <Briefcase className="w-5 h-5" />
                I'm Hiring
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </button>
              
              <button
                onClick={() => handleLogin('student')}
                className="px-8 py-4 bg-white/10 backdrop-blur-sm text-white border-2 border-white/20 rounded-xl font-semibold text-lg hover:bg-white/20 transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-2"
              >
                <GraduationCap className="w-5 h-5" />
                I'm Looking for Jobs
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-8 mt-20">
              {[
                { icon: Zap, title: 'Instant Analysis', desc: 'AI extracts skills in seconds' },
                { icon: TrendingUp, title: 'Smart Scoring', desc: 'Precise compatibility matching' },
                { icon: Award, title: 'Best Matches', desc: 'Find perfect candidates faster' }
              ].map((feature, i) => (
                <div key={i} className="p-6 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl hover:bg-white/10 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mb-4 mx-auto">
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                  <p className="text-gray-400">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <style>{`
          @keyframes blob {
            0%, 100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.9); }
          }
          .animate-blob {
            animation: blob 7s infinite;
          }
          .animation-delay-2000 {
            animation-delay: 2s;
          }
          .animation-delay-4000 {
            animation-delay: 4s;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-xl shadow-2xl backdrop-blur-sm border ${
          notification.type === 'success' 
            ? 'bg-green-500/90 border-green-400/50' 
            : 'bg-red-500/90 border-red-400/50'
        } text-white animate-slide-in`}>
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            {notification.message}
          </div>
        </div>
      )}

      <nav className="bg-black/20 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">TalentAI</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="px-4 py-2 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
              <span className="text-white font-medium">
                {userType === 'company' ? '🏢 Company' : '🎓 Student'}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-500/20 backdrop-blur-sm text-red-300 rounded-lg hover:bg-red-500/30 transition-all flex items-center gap-2 border border-red-500/30"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-8 py-8">
        {userType === 'company' && (
          <div className="space-y-8">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8">
              <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-2">
                <Briefcase className="w-8 h-8 text-purple-400" />
                Post a New Job
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-gray-300 mb-2 font-medium">Company Name</label>
                  <input
                    type="text"
                    value={jobFormData.company_name}
                    onChange={(e) => setJobFormData({...jobFormData, company_name: e.target.value})}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g., Tech Innovations Inc."
                  />
                </div>
                
                <div>
                  <label className="block text-gray-300 mb-2 font-medium">Job Title</label>
                  <input
                    type="text"
                    value={jobFormData.job_title}
                    onChange={(e) => setJobFormData({...jobFormData, job_title: e.target.value})}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g., Senior Full Stack Developer"
                  />
                </div>
                
                <div>
                  <label className="block text-gray-300 mb-2 font-medium">Job Description</label>
                  <textarea
                    value={jobFormData.job_description}
                    onChange={(e) => setJobFormData({...jobFormData, job_description: e.target.value})}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 h-32 resize-none"
                    placeholder="Describe the role, responsibilities, and required skills..."
                  />
                </div>
                
                <button
                  onClick={handlePostJob}
                  disabled={loading}
                  className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold hover:shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Post Job & Extract Skills with AI
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8">
              <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-2">
                <FileText className="w-8 h-8 text-purple-400" />
                Your Posted Jobs ({postedJobs.length})
              </h2>
              
              {postedJobs.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No jobs posted yet. Create your first job posting above!</p>
              ) : (
                <div className="space-y-4">
                  {postedJobs.map(job => (
                    <div key={job.id} className="bg-white/5 border border-white/10 rounded-xl p-6 hover:bg-white/10 transition-all">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-xl font-bold text-white mb-1">{job.job_title}</h3>
                          <p className="text-gray-400">{job.company_name}</p>
                        </div>
                        <button
                          onClick={() => setSelectedJob(selectedJob?.id === job.id ? null : job)}
                          className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-all flex items-center gap-2"
                        >
                          <Eye className="w-4 h-4" />
                          {selectedJob?.id === job.id ? 'Hide' : 'View'} Details
                        </button>
                      </div>
                      
                      {selectedJob?.id === job.id && (
                        <div className="mt-4 space-y-4 bg-black/20 p-4 rounded-lg">
                          <div>
                            <h4 className="text-purple-400 font-semibold mb-2">AI-Extracted Skills:</h4>
                            <div className="space-y-2">
                              <div>
                                <p className="text-xs text-gray-400 mb-1">Mandatory Skills:</p>
                                <div className="flex flex-wrap gap-2">
                                  {job.requirements.mandatory_skills.map((skill, i) => (
                                    <span key={i} className="px-3 py-1 bg-red-500/20 text-red-300 rounded-full text-sm border border-red-500/30">
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <p className="text-xs text-gray-400 mb-1">Important Skills:</p>
                                <div className="flex flex-wrap gap-2">
                                  {job.requirements.important_skills.map((skill, i) => (
                                    <span key={i} className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-full text-sm border border-yellow-500/30">
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="text-purple-400 font-semibold mb-2">Applicants ({job.applicants?.length || 0}):</h4>
                            {job.applicants?.length > 0 ? (
                              <div className="space-y-2">
                                {job.applicants.sort((a, b) => b.match_result.match_score - a.match_result.match_score).map((applicant, i) => (
                                  <div key={i} className="bg-white/5 p-4 rounded-lg border border-white/10">
                                    <div className="flex justify-between items-center mb-2">
                                      <div>
                                        <h5 className="text-white font-semibold">{applicant.student_info.name}</h5>
                                        <p className="text-gray-400 text-sm">{applicant.student_info.email}</p>
                                        <p className="text-gray-400 text-sm">{applicant.student_info.college}</p>
                                      </div>
                                      <div className="text-right">
                                        <div className={`text-3xl font-bold ${
                                          applicant.match_result.match_score >= 75 ? 'text-green-400' :
                                          applicant.match_result.match_score >= 50 ? 'text-yellow-400' : 'text-red-400'
                                        }`}>
                                          {applicant.match_result.match_score}%
                                        </div>
                                        <p className="text-gray-400 text-sm">Match Score</p>
                                      </div>
                                    </div>
                                    <p className="text-gray-300 text-sm mb-2">{applicant.match_result.summary}</p>
                                    <div className="flex gap-2 flex-wrap">
                                      {applicant.match_result.strengths.slice(0, 5).map((strength, j) => (
                                        <span key={j} className="px-2 py-1 bg-green-500/20 text-green-300 rounded text-xs">
                                          ✓ {strength}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-gray-500 text-sm">No applications yet</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {userType === 'student' && (
          <div className="space-y-8">
            {!hasUploadedResume ? (
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8">
                <div className="max-w-2xl mx-auto text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center mb-6 mx-auto">
                    <Upload className="w-10 h-10 text-white" />
                  </div>
                  <h2 className="text-4xl font-bold text-white mb-4">Upload Your Resume</h2>
                  <p className="text-gray-300 mb-8 text-lg">
                    To get started, please upload your resume. Our AI will analyze it and match you with the best job opportunities.
                  </p>
                  
                  <label className="block">
                    <div className="px-8 py-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold text-lg hover:shadow-2xl hover:shadow-purple-500/50 transition-all cursor-pointer inline-flex items-center gap-3 disabled:opacity-50">
                      {loading ? (
                        <>
                          <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Analyzing Resume with AI...
                        </>
                      ) : (
                        <>
                          <Upload className="w-6 h-6" />
                          Choose Resume (PDF only)
                        </>
                      )}
                    </div>
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleInitialResumeUpload}
                      className="hidden"
                      disabled={loading}
                    />
                  </label>
                  
                  <p className="text-gray-500 text-sm mt-4">
                    Supported format: PDF • AI-powered skill extraction
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-xl p-6">
                  <div className="flex items-start gap-4">
                    <CheckCircle className="w-6 h-6 text-green-400 mt-1" />
                    <div className="flex-1">
                      <p className="text-white font-bold text-lg mb-2">Resume Analyzed Successfully!</p>
                      {studentInfo && (
                        <div className="space-y-2 mb-3">
                          <p className="text-gray-300 text-sm">
                            <span className="text-green-400">Name:</span> {studentInfo.name}
                          </p>
                          <p className="text-gray-300 text-sm">
                            <span className="text-green-400">Email:</span> {studentInfo.email}
                          </p>
                          {studentInfo.college && (
                            <p className="text-gray-300 text-sm">
                              <span className="text-green-400">College:</span> {studentInfo.college}
                            </p>
                          )}
                        </div>
                      )}
                      {studentSkills && (
                        <div className="space-y-2">
                          {studentSkills.technical_skills?.length > 0 && (
                            <div>
                              <p className="text-purple-400 text-sm font-semibold mb-1">Technical Skills:</p>
                              <div className="flex flex-wrap gap-2">
                                {studentSkills.technical_skills.slice(0, 8).map((skill, i) => (
                                  <span key={i} className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs border border-purple-500/30">
                                    {skill}
                                  </span>
                                ))}
                                {studentSkills.technical_skills.length > 8 && (
                                  <span className="px-2 py-1 bg-white/10 text-gray-300 rounded-full text-xs">
                                    +{studentSkills.technical_skills.length - 8} more
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                          {studentSkills.tools?.length > 0 && (
                            <div>
                              <p className="text-blue-400 text-sm font-semibold mb-1">Tools & Frameworks:</p>
                              <div className="flex flex-wrap gap-2">
                                {studentSkills.tools.slice(0, 6).map((tool, i) => (
                                  <span key={i} className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs border border-blue-500/30">
                                    {tool}
                                  </span>
                                ))}
                                {studentSkills.tools.length > 6 && (
                                  <span className="px-2 py-1 bg-white/10 text-gray-300 rounded-full text-xs">
                                    +{studentSkills.tools.length - 6} more
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <label className="cursor-pointer">
                      <div className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all text-sm whitespace-nowrap">
                        Change Resume
                      </div>
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={handleInitialResumeUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8">
                  <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-2">
                    <Briefcase className="w-8 h-8 text-purple-400" />
                    Available Positions ({availableJobs.length})
                  </h2>
                  
                  {availableJobs.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-400 text-lg">No jobs available yet. Check back soon!</p>
                    </div>
                  ) : (
                    <div className="grid gap-6">
                      {availableJobs.map(job => (
                        <div key={job.id} className="bg-gradient-to-br from-white/10 to-white/5 border border-white/20 rounded-xl p-6 hover:shadow-xl hover:shadow-purple-500/20 transition-all">
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex-1">
                              <h3 className="text-2xl font-bold text-white mb-2">{job.job_title}</h3>
                              <p className="text-purple-300 mb-2 flex items-center gap-2">
                                <Building2 className="w-4 h-4" />
                                {job.company_name}
                              </p>
                              <p className="text-gray-300 text-sm mb-4">{job.job_description.slice(0, 150)}...</p>
                              
                              <div className="mb-4">
                                <h4 className="text-purple-400 font-semibold mb-2 text-sm">Required Skills:</h4>
                                <div className="flex flex-wrap gap-2">
                                  {job.requirements.mandatory_skills.slice(0, 6).map((skill, i) => (
                                    <span key={i} className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs border border-purple-500/30">
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          {applicationResults[job.id] ? (
                            <div className="bg-black/30 p-4 rounded-lg border border-white/10">
                              <div className="flex items-center justify-between mb-3">
                                <span className="text-white font-semibold">Your Match Score:</span>
                                <div className={`text-3xl font-bold ${
                                  applicationResults[job.id].match_result.match_score >= 75 ? 'text-green-400' :
                                  applicationResults[job.id].match_result.match_score >= 50 ? 'text-yellow-400' : 'text-red-400'
                                }`}>
                                  {applicationResults[job.id].match_result.match_score}%
                                </div>
                              </div>
                              <p className="text-gray-300 text-sm mb-2">
                                {applicationResults[job.id].match_result.summary}
                              </p>
                              <div className="flex items-center gap-2 text-green-400 text-sm">
                                <CheckCircle className="w-4 h-4" />
                                Application submitted successfully!
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleApplyToJob(job.id)}
                              disabled={loading}
                              className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold hover:shadow-xl hover:shadow-purple-500/50 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                              {loading ? (
                                <>
                                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                  Processing...
                                </>
                              ) : (
                                <>
                                  <Zap className="w-5 h-5" />
                                  Apply with AI Match Analysis
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default TalentPlatform;