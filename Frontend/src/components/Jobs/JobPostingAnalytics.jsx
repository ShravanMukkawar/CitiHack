import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Users, 
  Briefcase, 
  GraduationCap, 
  ChevronDown, 
  ChevronUp,
  UserCircle,
  Mail,
  Phone,
  Globe,
  Book,
  Award,
  Calendar,
  MapPin,
  X,
  ExternalLink
} from 'lucide-react';
import Badge from '../shared/Badge';

const JobPostingAnalytics = ({ recruiter }) => {
  const [jobPostings, setJobPostings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedJob, setExpandedJob] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);

  useEffect(() => {
    fetchJobPostings();
  }, [recruiter]);

  const fetchJobPostings = async () => {
    try {
      setLoading(true);
      console.log(recruiter);
      // Use Firebase UID instead of MongoDB _id
      const response = await fetch(`http://localhost:8000/api/jobs/recruiter/${recruiter.uid}`);
      const data = await response.json();
      
      // For each job, fetch its applications
      const jobsWithApplications = await Promise.all(
        data.map(async (job) => {
          const applicationsResponse = await fetch(`http://localhost:8000/api/applications/job/${job._id}`);
          const applications = await applicationsResponse.json();
          return {
            ...job,
            applications: applications,
            totalApplications: applications.length,
            shortlisted: applications.filter(app => ['shortlisted', 'interviewed', 'accepted'].includes(app.status)).length,
            highMatch: applications.filter(app => app.student?.resumeAnalysis?.skills?.skillDensity > 0.7).length,
            universities: [...new Set(applications.map(app => app.student?.university).filter(Boolean))].length
          };
        })
      );

      setJobPostings(jobsWithApplications);
    } catch (error) {
      console.error('Error fetching job postings:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusClass = (status) => {
    const classes = {
      active: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800',
      draft: 'bg-yellow-100 text-yellow-800'
    };
    return classes[status] || 'bg-gray-100 text-gray-800';
  };

  const JobCard = ({ job }) => {
    const isExpanded = expandedJob === job._id;

    return (
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {/* Job Header */}
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{job.title}</h3>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Briefcase size={16} />
                <span>{job.company}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusClass(job.status)}`}>
                  {job.status}
                </span>
              </div>
            </div>
            <button
              onClick={() => setExpandedJob(isExpanded ? null : job._id)}
              className="text-gray-500 hover:text-gray-700"
            >
              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-4 gap-4 mt-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600 mb-1">Total Applications</div>
              <div className="text-2xl font-semibold text-blue-600">{job.totalApplications}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600 mb-1">Shortlisted</div>
              <div className="text-2xl font-semibold text-purple-600">{job.shortlisted}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600 mb-1">High Matches</div>
              <div className="text-2xl font-semibold text-green-600">{job.highMatch}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600 mb-1">Universities</div>
              <div className="text-2xl font-semibold text-indigo-600">{job.universities}</div>
            </div>
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="border-t border-gray-200 p-6">
            <div className="space-y-8">
              {/* Application Status Distribution */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <BarChart3 className="mr-2 text-indigo-600" size={20} />
                  Application Status Distribution
                </h4>
                <div className="space-y-3">
                  {['applied', 'reviewed', 'shortlisted', 'interviewed', 'accepted', 'rejected'].map(status => {
                    const count = job.applications.filter(app => app.status === status).length;
                    const percentage = (count / job.totalApplications) * 100;
                    return (
                      <div key={status} className="flex items-center gap-3">
                        <div className="w-32 text-sm font-medium capitalize">{status}</div>
                        <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              status === 'accepted' ? 'bg-green-500' :
                              status === 'rejected' ? 'bg-red-500' :
                              status === 'shortlisted' ? 'bg-yellow-500' :
                              status === 'interviewed' ? 'bg-purple-500' :
                              'bg-blue-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <div className="w-20 text-sm font-medium text-gray-700">{count} ({Math.round(percentage)}%)</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Student Applications List */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Users className="mr-2 text-indigo-600" size={20} />
                  Student Applications
                </h4>
                <div className="overflow-hidden rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">University</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Match Score</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applied On</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {job.applications.map((application) => (
                        <tr key={application._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                                <span className="text-sm font-medium text-indigo-600">
                                  {application.student?.name?.charAt(0) || '?'}
                                </span>
                              </div>
                              <div className="ml-3">
                                <div className="text-sm font-medium text-gray-900">{application.student?.name || 'N/A'}</div>
                                <div className="text-sm text-gray-500">{application.student?.email || 'N/A'}</div>
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedStudent(application.student);
                                  setShowStudentModal(true);
                                }}
                                className="ml-4 text-indigo-600 hover:text-indigo-900"
                              >
                                <ExternalLink size={16} />
                              </button>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <GraduationCap size={16} className="text-gray-400 mr-2" />
                              <span className="text-sm text-gray-900">{application.student?.university || 'N/A'}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                              ${application.status === 'accepted' ? 'bg-green-100 text-green-800' :
                                application.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                application.status === 'shortlisted' ? 'bg-yellow-100 text-yellow-800' :
                                application.status === 'interviewed' ? 'bg-purple-100 text-purple-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                              {application.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className={`h-2 w-24 rounded-full ${
                                (application.student?.resumeAnalysis?.skills?.skillDensity || 0) > 0.7 ? 'bg-green-500' :
                                (application.student?.resumeAnalysis?.skills?.skillDensity || 0) > 0.4 ? 'bg-yellow-500' :
                                'bg-red-500'
                              }`}>
                                <div
                                  className="h-full rounded-full bg-opacity-90"
                                  style={{ width: `${(application.student?.resumeAnalysis?.skills?.skillDensity || 0) * 100}%` }}
                                />
                              </div>
                              <span className="ml-2 text-sm text-gray-700">
                                {Math.round((application.student?.resumeAnalysis?.skills?.skillDensity || 0) * 100)}%
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(application.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Universities Breakdown */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <GraduationCap className="mr-2 text-indigo-600" size={20} />
                  Top Universities
                </h4>
                <div className="grid gap-3">
                  {Object.entries(
                    job.applications.reduce((acc, app) => {
                      const uni = app.student?.university;
                      if (uni) acc[uni] = (acc[uni] || 0) + 1;
                      return acc;
                    }, {})
                  )
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 5)
                    .map(([university, count], index) => (
                      <div key={university} 
                        className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-gray-50 to-white border border-gray-100 hover:border-indigo-100 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-semibold">
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{university}</div>
                            <div className="text-sm text-gray-500">{count} applicant{count !== 1 ? 's' : ''}</div>
                          </div>
                        </div>
                        <Badge variant="default" className="bg-indigo-100 text-indigo-700">
                          {Math.round((count / job.totalApplications) * 100)}%
                        </Badge>
                      </div>
                    ))
                  }
                </div>
              </div>

              {/* View Details Button */}
              <div className="flex justify-end mt-6">
                <button
                  onClick={() => window.location.href = `/recruitment-analysis/job/${job._id}`}
                  className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm hover:shadow-md"
                >
                  <BarChart3 size={18} />
                  View Detailed Analysis
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold text-gray-900">Job Postings Analytics</h2>
        <div className="flex items-center gap-2">
          <Badge variant="default">
            <Briefcase size={16} className="mr-1" />
            {jobPostings.length} Jobs Posted
          </Badge>
          <Badge variant="default">
            <Users size={16} className="mr-1" />
            {jobPostings.reduce((acc, job) => acc + job.totalApplications, 0)} Total Applications
          </Badge>
        </div>
      </div>

      <div className="grid gap-6">
        {jobPostings.map(job => (
          <JobCard key={job._id} job={job} />
        ))}
      </div>

      {jobPostings.length === 0 && (
        <div className="text-center py-8">
          <Briefcase className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Jobs Posted Yet</h3>
          <p className="text-gray-600">Start posting jobs to see analytics and applications.</p>
        </div>
      )}

      {/* Student Profile Modal */}
      {showStudentModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-semibold text-gray-900">Student Profile</h3>
              <button
                onClick={() => setShowStudentModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="h-20 w-20 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-3xl font-semibold text-indigo-600">
                      {selectedStudent.name?.charAt(0) || '?'}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-2xl font-semibold text-gray-900">{selectedStudent.name}</h4>
                    <p className="text-gray-500 flex items-center mt-1">
                      <Mail size={16} className="mr-2" />
                      {selectedStudent.email}
                    </p>
                    {selectedStudent.phone && (
                      <p className="text-gray-500 flex items-center mt-1">
                        <Phone size={16} className="mr-2" />
                        {selectedStudent.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Education */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h5 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <GraduationCap className="mr-2" size={20} />
                  Education
                </h5>
                <div className="space-y-4">
                  <div className="flex items-start">
                    <div className="flex-grow">
                      <p className="font-medium text-gray-900">{selectedStudent.university}</p>
                      <p className="text-gray-600">{selectedStudent.branch || 'Branch not specified'}</p>
                      {selectedStudent.graduationYear && (
                        <p className="text-gray-500 flex items-center mt-1">
                          <Calendar size={16} className="mr-2" />
                          Graduating {selectedStudent.graduationYear}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Skills Analysis */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h5 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Award className="mr-2" size={20} />
                  Skills Analysis
                </h5>
                <div className="space-y-4">
                  {selectedStudent.resumeAnalysis?.skills?.skills?.map((skill, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-gray-700">{skill}</span>
                      <div className="flex items-center">
                        <div className="w-32 h-2 bg-gray-200 rounded-full mr-2">
                          <div
                            className="h-full bg-indigo-600 rounded-full"
                            style={{ width: `${(selectedStudent.resumeAnalysis?.skills?.skillDensity || 0) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interests */}
              {selectedStudent.resumeAnalysis?.interests?.interests && (
                <div className="bg-gray-50 rounded-lg p-6">
                  <h5 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Book className="mr-2" size={20} />
                    Interests
                  </h5>
                  <div className="flex flex-wrap gap-2">
                    {selectedStudent.resumeAnalysis.interests.interests.map((interest, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* GitHub Projects */}
              {selectedStudent.githubData && (
                <div className="bg-gray-50 rounded-lg p-6">
                  <h5 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Globe className="mr-2" size={20} />
                    GitHub Projects
                  </h5>
                  <div className="space-y-4">
                    {selectedStudent.githubData.repositories?.map((repo, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4 bg-white">
                        <h6 className="font-medium text-gray-900">{repo.name}</h6>
                        <p className="text-gray-600 text-sm mt-1">{repo.description}</p>
                        <div className="flex items-center mt-2 text-sm text-gray-500">
                          <span className="mr-4">⭐ {repo.stars}</span>
                          <span>🔀 {repo.forks}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Location */}
              {selectedStudent.location && (
                <div className="bg-gray-50 rounded-lg p-6">
                  <h5 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <MapPin className="mr-2" size={20} />
                    Location
                  </h5>
                  <p className="text-gray-700">{selectedStudent.location}</p>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4">
              <div className="flex justify-end">
                <button
                  onClick={() => setShowStudentModal(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobPostingAnalytics;