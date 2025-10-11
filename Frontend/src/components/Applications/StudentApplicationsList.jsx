import React, { useState, useEffect } from 'react';
import { Briefcase, Calendar, Eye, Download, Building, MapPin, DollarSign, Clock, TrendingUp } from 'lucide-react';
import Badge from '../shared/Badge';
import Toast from '../shared/Toast';

const StudentApplicationsList = ({ student }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, [student]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      
      if (!student?._id) {
        setApplications([]);
        setLoading(false);
        return;
      }

      const response = await fetch(`http://localhost:8000/api/applications/student/${student._id}`);
      const data = await response.json();
      
      if (response.ok) {
        setApplications(data);
      } else {
        console.error('Failed to fetch applications:', data.error);
        setApplications([]);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    const icons = {
      applied: Clock,
      reviewed: Eye,
      shortlisted: TrendingUp,
      interviewed: Calendar,
      accepted: Building,
      rejected: 'X',
      placed: Building
    };
    return icons[status] || Clock;
  };

  const getTimelineSteps = (status) => {
    const allSteps = [
      { key: 'applied', label: 'Applied', completed: true },
      { key: 'reviewed', label: 'Reviewed', completed: ['reviewed', 'shortlisted', 'interviewed', 'accepted', 'placed'].includes(status) },
      { key: 'shortlisted', label: 'Shortlisted', completed: ['shortlisted', 'interviewed', 'accepted', 'placed'].includes(status) },
      { key: 'interviewed', label: 'Interviewed', completed: ['interviewed', 'accepted', 'placed'].includes(status) },
      { key: 'accepted', label: 'Accepted', completed: ['accepted', 'placed'].includes(status) }
    ];

    if (status === 'rejected') {
      return [
        { key: 'applied', label: 'Applied', completed: true },
        { key: 'rejected', label: 'Rejected', completed: true, isRejected: true }
      ];
    }

    return allSteps;
  };

  const ApplicationCard = ({ application }) => {
    const { job, status, appliedAt, remarks } = application;
    const StatusIcon = getStatusIcon(status);
    
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-lg font-semibold text-gray-900">{job?.title || 'Unknown Position'}</h3>
              <Badge variant={status}>{status}</Badge>
            </div>
            
            <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
              <div className="flex items-center gap-1">
                <Building size={14} />
                <span>{job?.recruiter?.company || 'Unknown Company'}</span>
              </div>
              <div className="flex items-center gap-1">
                <MapPin size={14} />
                <span>{job?.location || 'Location not specified'}</span>
              </div>
              <div className="flex items-center gap-1">
                <DollarSign size={14} />
                <span>{job?.salaryRange || 'Salary not disclosed'}</span>
              </div>
            </div>

            <div className="text-xs text-gray-500 mb-4">
              Applied: {new Date(appliedAt).toLocaleString()}
            </div>
          </div>

          <div className="flex flex-col gap-2 ml-4">
            <button
              onClick={() => setSelectedApplication(application)}
              className="flex items-center gap-2 px-3 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-sm"
            >
              <Eye size={14} />
              View Details
            </button>
          </div>
        </div>

        {/* Application Timeline */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Application Progress</h4>
          <div className="flex items-center gap-2">
            {getTimelineSteps(status).map((step, index) => (
              <React.Fragment key={step.key}>
                <div className={`flex items-center gap-2 ${step.completed ? (step.isRejected ? 'text-red-600' : 'text-green-600') : 'text-gray-400'}`}>
                  <div className={`w-3 h-3 rounded-full ${step.completed ? (step.isRejected ? 'bg-red-600' : 'bg-green-600') : 'bg-gray-300'}`}></div>
                  <span className="text-xs font-medium">{step.label}</span>
                </div>
                {index < getTimelineSteps(status).length - 1 && (
                  <div className={`flex-1 h-px ${step.completed ? 'bg-green-300' : 'bg-gray-200'} mx-2`}></div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {remarks && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-700">Recruiter Remarks:</span>
            <p className="text-sm text-gray-600 mt-1">{remarks}</p>
          </div>
        )}

        {job?.skillsRequired && job.skillsRequired.length > 0 && (
          <div>
            <span className="text-sm font-medium text-gray-700">Required Skills:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {job.skillsRequired.slice(0, 5).map((skill, index) => (
                <Badge key={index} variant="default" className="text-xs">
                  {skill}
                </Badge>
              ))}
              {job.skillsRequired.length > 5 && (
                <Badge variant="default" className="text-xs">
                  +{job.skillsRequired.length - 5} more
                </Badge>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const ApplicationDetailsModal = ({ application, onClose }) => {
    const { job, status, appliedAt, remarks } = application;
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{job?.title}</h2>
                <div className="flex items-center gap-4 text-gray-600">
                  <span>{job?.recruiter?.company}</span>
                  <span>{job?.location}</span>
                  <Badge variant={status}>{status}</Badge>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Application Timeline</h3>
                <div className="space-y-3">
                  {getTimelineSteps(status).map((step) => (
                    <div key={step.key} className={`flex items-center gap-3 ${step.completed ? (step.isRejected ? 'text-red-600' : 'text-green-600') : 'text-gray-400'}`}>
                      <div className={`w-4 h-4 rounded-full ${step.completed ? (step.isRejected ? 'bg-red-600' : 'bg-green-600') : 'bg-gray-300'}`}></div>
                      <span className="font-medium">{step.label}</span>
                      {step.key === 'applied' && (
                        <span className="text-sm text-gray-500">- {new Date(appliedAt).toLocaleString()}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Job Description</h3>
                <p className="text-gray-600 whitespace-pre-line">{job?.description || 'No description available'}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Salary Range</h3>
                  <p className="text-gray-600">{job?.salaryRange || 'Not disclosed'}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Employment Type</h3>
                  <p className="text-gray-600">{job?.employmentType || 'Not specified'}</p>
                </div>
              </div>

              {job?.skillsRequired && job.skillsRequired.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Required Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {job.skillsRequired.map((skill, index) => (
                      <Badge key={index} variant="default">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {job?.interestsRequired && job.interestsRequired.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Required Interests</h3>
                  <div className="flex flex-wrap gap-2">
                    {job.interestsRequired.map((interest, index) => (
                      <Badge key={index} variant="default">
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {remarks && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Recruiter Feedback</h3>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-gray-600">{remarks}</p>
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Application Details</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Applied Date:</span>
                    <span className="ml-2">{new Date(appliedAt).toLocaleDateString()}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Current Status:</span>
                    <span className="ml-2">
                      <Badge variant={status}>{status}</Badge>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const getApplicationStats = () => {
    const stats = {
      total: applications.length,
      pending: applications.filter(app => ['applied', 'reviewed'].includes(app.status)).length,
      inProgress: applications.filter(app => ['shortlisted', 'interviewed'].includes(app.status)).length,
      accepted: applications.filter(app => app.status === 'accepted').length,
      rejected: applications.filter(app => app.status === 'rejected').length,
    };
    return stats;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const stats = getApplicationStats();

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">My Applications</h2>
      </div>

      {/* Stats Overview */}
      {applications.length > 0 && (
        <div className="grid grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Total</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <div className="text-sm text-gray-600">Pending</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.inProgress}</div>
            <div className="text-sm text-gray-600">In Progress</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.accepted}</div>
            <div className="text-sm text-gray-600">Accepted</div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
            <div className="text-sm text-gray-600">Rejected</div>
          </div>
        </div>
      )}

      {applications.length === 0 ? (
        <div className="text-center py-8">
          <Briefcase className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Applications Yet</h3>
          <p className="text-gray-600">
            You haven't applied to any jobs yet. Browse available opportunities to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {applications.map((application) => (
            <ApplicationCard key={application._id} application={application} />
          ))}
        </div>
      )}

      {selectedApplication && (
        <ApplicationDetailsModal
          application={selectedApplication}
          onClose={() => setSelectedApplication(null)}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default StudentApplicationsList;
