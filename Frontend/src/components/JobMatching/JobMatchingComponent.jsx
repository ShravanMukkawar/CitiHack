import React, { useState, useEffect } from 'react';
import { Target, Star, BookOpen, Building, MapPin, DollarSign, Clock, TrendingUp, Eye, Bookmark, BookmarkCheck, RefreshCw, AlertCircle, Check, X } from 'lucide-react';

const JobMatchingComponent = ({ studentId }) => {
  const [matchingScores, setMatchingScores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [bookmarkedJobs, setBookmarkedJobs] = useState(new Set());
  const [toast, setToast] = useState(null);

  // Fetch student's job matching scores
  const fetchMatchingScores = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/matching/student/${studentId}/scores`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      
      if (data.success) {
        setMatchingScores(data.data.matches);
        
        // Update bookmarked jobs set
        const bookmarked = new Set();
        data.data.matches.forEach(match => {
          if (match.isBookmarked) {
            bookmarked.add(match.job.id);
          }
        });
        setBookmarkedJobs(bookmarked);
      } else {
        showToast('Error fetching matching scores', 'error');
      }
    } catch (error) {
      console.error('Error fetching matching scores:', error);
      showToast('Failed to fetch job matches', 'error');
    }
    setLoading(false);
  };

  // Calculate detailed matching score for a specific job
  const calculateDetailedScore = async (jobId) => {
    setCalculating(true);
    try {
      const response = await fetch(`/api/matching/calculate/${studentId}/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      
      if (data.success) {
        setSelectedJob(data.data);
        showToast('Detailed analysis complete!', 'success');
      } else {
        showToast('Error calculating detailed score', 'error');
      }
    } catch (error) {
      console.error('Error calculating detailed score:', error);
      showToast('Failed to calculate detailed score', 'error');
    }
    setCalculating(false);
  };

  // Toggle bookmark for a job
  const toggleBookmark = async (jobId) => {
    try {
      const response = await fetch(`/api/matching/student/${studentId}/job/${jobId}/bookmark`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      
      if (data.success) {
        const newBookmarkedJobs = new Set(bookmarkedJobs);
        if (data.data.isBookmarked) {
          newBookmarkedJobs.add(jobId);
        } else {
          newBookmarkedJobs.delete(jobId);
        }
        setBookmarkedJobs(newBookmarkedJobs);
        showToast(data.data.message, 'success');
      } else {
        showToast('Error updating bookmark', 'error');
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      showToast('Failed to update bookmark', 'error');
    }
  };

  // Show toast notification
  const showToast = (message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Get score color based on value
  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 60) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 40) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  // Get score badge color
  const getScoreBadgeColor = (score) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-blue-500';
    if (score >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  useEffect(() => {
    if (studentId) {
      fetchMatchingScores();
    }
  }, [studentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="animate-spin mr-2" size={20} />
        <span>Loading job matches...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Target className="text-blue-600" size={24} />
          <h2 className="text-2xl font-bold text-gray-900">Job Matching</h2>
        </div>
        <button
          onClick={fetchMatchingScores}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <RefreshCw size={16} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Job Matches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {matchingScores.map((match, index) => (
          <div key={match.job.id} className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="p-4">
              {/* Job Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 text-sm mb-1">{match.job.title}</h3>
                  <div className="flex items-center text-gray-600 text-xs mb-1">
                    <Building size={12} className="mr-1" />
                    <span>{match.job.company}</span>
                  </div>
                  <div className="flex items-center text-gray-600 text-xs">
                    <MapPin size={12} className="mr-1" />
                    <span>{match.job.location}</span>
                  </div>
                </div>
                <button
                  onClick={() => toggleBookmark(match.job.id)}
                  className="p-1.5 rounded-full hover:bg-gray-100 transition-colors"
                >
                  {bookmarkedJobs.has(match.job.id) ? (
                    <BookmarkCheck className="text-blue-600" size={16} />
                  ) : (
                    <Bookmark className="text-gray-400" size={16} />
                  )}
                </button>
              </div>

              {/* Overall Score */}
              <div className={`rounded-lg border p-3 mb-3 ${getScoreColor(match.scores.total)}`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Match Score</span>
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${getScoreBadgeColor(match.scores.total)}`}></div>
                    <span className="text-lg font-bold">{match.scores.total}%</span>
                  </div>
                </div>
              </div>

              {/* Individual Scores */}
              <div className="space-y-2 mb-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Skills</span>
                  <span className="font-medium">{match.scores.skills}%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Interests</span>
                  <span className="font-medium">{match.scores.interests}%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Embeddings</span>
                  <span className="font-medium">{match.scores.embeddings}%</span>
                </div>
              </div>

              {/* Job Details */}
              {match.job.employmentType && (
                <div className="flex items-center text-xs text-gray-600 mb-2">
                  <Clock size={12} className="mr-1" />
                  <span>{match.job.employmentType}</span>
                </div>
              )}
              
              {match.job.salaryRange && (
                <div className="flex items-center text-xs text-gray-600 mb-3">
                  <DollarSign size={12} className="mr-1" />
                  <span>{match.job.salaryRange}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex space-x-2">
                <button
                  onClick={() => calculateDetailedScore(match.job.id)}
                  disabled={calculating}
                  className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm disabled:opacity-50"
                >
                  {calculating ? (
                    <RefreshCw className="animate-spin" size={14} />
                  ) : (
                    <Eye size={14} />
                  )}
                  <span>Details</span>
                </button>
                <button className="flex-1 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-sm">
                  Apply
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* No matches found */}
      {matchingScores.length === 0 && !loading && (
        <div className="text-center py-12">
          <AlertCircle className="mx-auto text-gray-400 mb-4" size={48} />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Job Matches Found</h3>
          <p className="text-gray-600 mb-4">We couldn't find any job matches for your profile.</p>
          <button
            onClick={fetchMatchingScores}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Detailed Score Modal */}
      {selectedJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Detailed Job Match Analysis</h3>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6">
              {/* Job Info */}
              <div className="mb-6">
                <h4 className="font-semibold text-lg mb-2">{selectedJob.job.title}</h4>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <span className="flex items-center"><Building size={14} className="mr-1" />{selectedJob.job.company}</span>
                  <span className="flex items-center"><MapPin size={14} className="mr-1" />{selectedJob.job.location}</span>
                </div>
              </div>

              {/* Overall Scores */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className={`rounded-lg border p-4 text-center ${getScoreColor(selectedJob.scores.total)}`}>
                  <div className="text-2xl font-bold mb-1">{selectedJob.scores.total}%</div>
                  <div className="text-sm">Total Score</div>
                </div>
                <div className={`rounded-lg border p-4 text-center ${getScoreColor(selectedJob.scores.skills)}`}>
                  <div className="text-2xl font-bold mb-1">{selectedJob.scores.skills}%</div>
                  <div className="text-sm">Skills</div>
                </div>
                <div className={`rounded-lg border p-4 text-center ${getScoreColor(selectedJob.scores.interests)}`}>
                  <div className="text-2xl font-bold mb-1">{selectedJob.scores.interests}%</div>
                  <div className="text-sm">Interests</div>
                </div>
                <div className={`rounded-lg border p-4 text-center ${getScoreColor(selectedJob.scores.embeddings)}`}>
                  <div className="text-2xl font-bold mb-1">{selectedJob.scores.embeddings}%</div>
                  <div className="text-sm">Embeddings</div>
                </div>
              </div>

              {/* Skills Breakdown */}
              {selectedJob.details.skills && selectedJob.details.skills.length > 0 && (
                <div className="mb-6">
                  <h5 className="font-semibold text-gray-900 mb-3">Skills Analysis</h5>
                  <div className="space-y-2">
                    {selectedJob.details.skills.map((skill, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-2">
                          {skill.matched ? (
                            <Check className="text-green-600" size={16} />
                          ) : (
                            <X className="text-red-600" size={16} />
                          )}
                          <span className="text-sm font-medium">{skill.skill}</span>
                          {skill.matched && skill.matchedWith && (
                            <span className="text-xs text-gray-600">→ {skill.matchedWith}</span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {skill.similarity && (
                            <span className="text-xs text-gray-500">{Math.round(skill.similarity * 100)}% sim</span>
                          )}
                          <span className="text-sm font-medium">{Math.round(skill.score || 0)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interests Breakdown */}
              {selectedJob.details.interests && selectedJob.details.interests.length > 0 && (
                <div className="mb-6">
                  <h5 className="font-semibold text-gray-900 mb-3">Interests Analysis</h5>
                  <div className="space-y-2">
                    {selectedJob.details.interests.map((interest, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-2">
                          {interest.matched ? (
                            <Check className="text-green-600" size={16} />
                          ) : (
                            <X className="text-red-600" size={16} />
                          )}
                          <span className="text-sm font-medium">{interest.interest}</span>
                          {interest.matched && interest.matchedWith && (
                            <span className="text-xs text-gray-600">→ {interest.matchedWith}</span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {interest.similarity && (
                            <span className="text-xs text-gray-500">{Math.round(interest.similarity * 100)}% sim</span>
                          )}
                          <span className="text-sm font-medium">{Math.round(interest.score || 0)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Summary */}
              {selectedJob.details.summary && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h5 className="font-semibold text-blue-900 mb-2">Match Summary</h5>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-blue-700">Skills Matched:</span>
                      <span className="font-medium ml-1">
                        {selectedJob.details.summary.skillsMatched || 0}/{selectedJob.details.summary.totalSkillsRequired || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-blue-700">Interests Matched:</span>
                      <span className="font-medium ml-1">
                        {selectedJob.details.summary.interestsMatched || 0}/{selectedJob.details.summary.totalInterestsRequired || 0}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-lg z-50 ${
          toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default JobMatchingComponent;
