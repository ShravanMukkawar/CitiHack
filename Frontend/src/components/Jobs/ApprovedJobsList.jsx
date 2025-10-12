import React, { useState, useEffect } from 'react';
import { Briefcase, MapPin, Clock, DollarSign, Users, Calendar, Building, Send, Eye, CheckCircle } from 'lucide-react';
import Badge from '../shared/Badge';
import Toast from '../shared/Toast';

const ApprovedJobsList = ({ student }) => {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [applicationLoading, setApplicationLoading] = useState(false);

  useEffect(() => {
    fetchApprovedJobs();
    fetchUserApplications();
  }, [student]);

  const fetchApprovedJobs = async () => {
    try {
      setLoading(true);
      
      // Only fetch jobs if student is verified
      if (!student?.verified) {
        setJobs([]);
        setLoading(false);
        return;
      }

      // Fetch jobs approved by TPO filtered by student's university and branch
      const university = student?.university || 'all';
      const branch = student?.branch || 'all';
      
      const response = await fetch(`http://localhost:8000/api/jobs/approved/${university}/branch/${branch}`);
      const data = await response.json();
      
      if (response.ok) {
        setJobs(data);
      } else {
        console.error('Failed to fetch jobs:', data.error);
        setJobs([]);
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserApplications = async () => {
    try {
      if (!student?._id) return;
      
      const response = await fetch(`http://localhost:8000/api/applications/student/${student._id}`);
      const data = await response.json();
      
      if (response.ok) {
        setApplications(data);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
    }
  };

  const hasApplied = (jobId) => {
    return applications.some(app => app.job === jobId || app.job._id === jobId);
  };

  const getApplicationStatus = (jobId) => {
    const application = applications.find(app => app.job === jobId || app.job._id === jobId);
    return application?.status || null;
  };

  const handleApplyToJob = async (job) => {
    if (!student?.verified) {
      setToast({ message: "You must be verified by TPO to apply for jobs", type: "error" });
      return;
    }

    setApplicationLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          studentId: student._id,
          jobId: job._id
        })
      });

      const data = await response.json();

      if (response.ok) {
        setToast({ message: "Application submitted successfully!", type: "success" });
        setShowApplicationModal(false);
        await fetchUserApplications(); // Refresh applications
      } else {
        setToast({ message: data.error || "Failed to submit application", type: "error" });
      }
    } catch (error) {
      console.error('Error applying to job:', error);
      setToast({ message: "Error submitting application", type: "error" });
    } finally {
      setApplicationLoading(false);
    }
  };

  const JobCard = ({ job }) => {
    const applied = hasApplied(job._id);
    const applicationStatus = getApplicationStatus(job._id);

    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
              <Badge variant="approved">Approved</Badge>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
              <div className="flex items-center gap-1">
                <Building size={16} />
                <span>{job.recruiter?.company || 'Company'}</span>
              </div>
              <div className="flex items-center gap-1">
                <MapPin size={16} />
                <span>{job.location}</span>
              </div>
              <div className="flex items-center gap-1">
                <DollarSign size={16} />
                <span>{job.salaryRange}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {applied && (
              <Badge variant={applicationStatus?.toLowerCase() || 'applied'}>
                {applicationStatus || 'Applied'}
              </Badge>
            )}
            <Badge variant="default">{job.employmentType}</Badge>
          </div>
        </div>

        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
          {job.description}
        </p>

        <div className="mb-4">
          <div className="grid grid-cols-1 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-700">Eligible Branches:</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {job.eligibleBranches && job.eligibleBranches.length > 0 ? (
                  job.eligibleBranches.map((branch, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {branch}
                    </Badge>
                  ))
                ) : (
                  <span className="ml-2 text-gray-600">{job.branch || 'All Branches'}</span>
                )}
              </div>
            </div>
            <div>
              <span className="font-medium text-gray-700">Posted:</span>
              <span className="ml-2">{new Date(job.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {job.skillsRequired && job.skillsRequired.length > 0 && (
          <div className="mb-4">
            <span className="font-medium text-gray-700 text-sm">Required Skills:</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {job.skillsRequired.map((skill, index) => (
                <Badge key={index} variant="default" className="text-xs">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-4 border-t border-gray-100">
          <button
            onClick={() => setSelectedJob(job)}
            className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <Eye size={16} />
            View Details
          </button>
          
          {!applied ? (
            <button
              onClick={() => {
                setSelectedJob(job);
                setShowApplicationModal(true);
              }}
              disabled={!student?.verified}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              <Send size={16} />
              Apply Now
            </button>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg">
              <CheckCircle size={16} />
              Applied
            </div>
          )}
        </div>
      </div>
    );
  };

  const JobDetailsModal = ({ job, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{job.title}</h2>
              <div className="flex items-center gap-4 text-gray-600">
                <span>{job.recruiter?.company}</span>
                <span>{job.location}</span>
                <Badge variant="approved">Approved by TPO</Badge>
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
              <h3 className="font-semibold text-gray-900 mb-2">Job Description</h3>
              <p className="text-gray-600 whitespace-pre-line">{job.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Salary Range</h3>
                <p className="text-gray-600">{job.salaryRange}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Employment Type</h3>
                <p className="text-gray-600">{job.employmentType}</p>
              </div>
            </div>

            {job.skillsRequired && job.skillsRequired.length > 0 && (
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

            {job.interestsRequired && job.interestsRequired.length > 0 && (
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
          </div>
        </div>
      </div>
    </div>
  );

  const ApplicationModal = ({ job, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirm Application</h3>
          <p className="text-gray-600 mb-6">
            Are you sure you want to apply for <strong>{job.title}</strong> at{' '}
            <strong>{job.recruiter?.company}</strong>?
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => handleApplyToJob(job)}
              disabled={applicationLoading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
            >
              {applicationLoading ? 'Applying...' : 'Confirm Application'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Available Job Opportunities</h2>
        <Badge variant="approved">{jobs.length} Jobs Available</Badge>
      </div>

      {!student?.verified && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">!</span>
            </div>
            <h3 className="font-semibold text-amber-800">Profile Verification Required</h3>
          </div>
          <p className="text-amber-700 text-sm mb-3">
            Your profile must be verified by the TPO before you can view and apply to job opportunities.
          </p>
          <div className="text-xs text-amber-600">
            <p><strong>Current Status:</strong> {student?.pendingVerification ? 'Verification Pending' : (student?.rejected ? 'Verification Rejected' : 'Not Submitted for Verification')}</p>
            {student?.rejectedAt && (
              <p><strong>Last Action:</strong> {new Date(student.rejectedAt).toLocaleDateString()}</p>
            )}
          </div>
        </div>
      )}

      {student?.verified && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">✓</span>
            </div>
            <h3 className="font-semibold text-green-800">Profile Verified</h3>
          </div>
          <p className="text-green-700 text-sm mt-1">
            Your profile has been verified by the TPO. You can now apply to approved job opportunities.
          </p>
        </div>
      )}

      {!student?.verified ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Briefcase className="h-8 w-8 text-amber-500" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Profile Verification Required</h3>
          <p className="text-gray-600 max-w-md mx-auto">
            Please wait for your TPO to verify your profile before you can access job opportunities. 
            Make sure all your profile information is complete and accurate.
          </p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-8">
          <Briefcase className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Jobs Available</h3>
          <p className="text-gray-600">
            There are currently no approved job opportunities for your branch ({student?.branch || 'Not specified'}). 
            {!student?.branch && (
              <span className="block mt-2 text-blue-600">
                Please update your branch in your profile to see relevant job opportunities.
              </span>
            )}
            Check back later for new opportunities.
          </p>
        </div>
      ) : (
        <div className="grid gap-6">
          {jobs.map((job) => (
            <JobCard key={job._id} job={job} />
          ))}
        </div>
      )}

      {selectedJob && !showApplicationModal && (
        <JobDetailsModal
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
        />
      )}

      {selectedJob && showApplicationModal && (
        <ApplicationModal
          job={selectedJob}
          onClose={() => {
            setShowApplicationModal(false);
            setSelectedJob(null);
          }}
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

export default ApprovedJobsList;
