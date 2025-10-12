import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const StudentProfile = ({ onProfileUpdate }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [editMode, setEditMode] = useState(true);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (user?.uid) {
      setLoading(true);
      fetch(`http://localhost:8000/api/students/${user.uid}`)
        .then(async res => {
          const data = await res.json();
          if (!res.ok || data.error) {
            setError(data.error || 'Failed to fetch profile');
            setShowToast(true);
            setProfile(null);
            setForm({});
          } else {
            setProfile(data);
            setForm(data);
          }
          setLoading(false);
        })
        .catch(() => {
          setError('Failed to fetch profile');
          setShowToast(true);
          setLoading(false);
        });
    }
  }, [user]);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = e => {
    const f = e.target.files[0];
    setResumeFile(f);
  };

  const handleSave = async e => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      // Ensure resumeSkills and resumeInterests are arrays
      const payload = {
        ...form,
        resumeSkills: Array.isArray(form.resumeSkills)
          ? form.resumeSkills
          : (typeof form.resumeSkills === 'string' ? form.resumeSkills.split(',').map(s => s.trim()).filter(Boolean) : []),
        resumeInterests: Array.isArray(form.resumeInterests)
          ? form.resumeInterests
          : (typeof form.resumeInterests === 'string' ? form.resumeInterests.split(',').map(s => s.trim()).filter(Boolean) : [])
      };
      const res = await fetch(`http://localhost:8000/api/students/${user.uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && !data.error) {
        setProfile(data.student);
        setForm(data.student);
        if (data.requiresVerification) {
          setSuccess('Profile updated successfully. Your profile changes require TPO verification before you can access job opportunities.');
        } else {
          setSuccess('Profile updated successfully');
        }
        setShowToast(true);
        setEditMode(false);
        
        // Call the callback to refresh student data in parent component
        if (onProfileUpdate) {
          onProfileUpdate();
        }
      } else {
        setError(data.error || 'Update failed');
        setShowToast(true);
      }
    } catch {
      setError('Update failed');
      setShowToast(true);
    }
    setLoading(false);
  };

  const handleUploadResume = async () => {
    if (!resumeFile) return setError('No file selected');
    if (!user?.uid) return setError('Not authenticated');
    setLoading(true);
    setError(null);
    try {
      // First upload to main backend
      const fd = new FormData();
      fd.append('resume', resumeFile);
      fd.append('firebaseUid', user.uid);
      if (form.githubId) fd.append('githubId', form.githubId);
      if (form.linkedInId) fd.append('linkedInId', form.linkedInId);
      
      // Single request to backend that will handle both upload and analysis
      const res = await fetch('http://localhost:8000/api/students/upload-and-analyze', {
        method: 'POST',
        body: fd
      });
      const data = await res.json();
      
      if (res.ok) {
        // Backend has already handled FastAPI analysis and MongoDB storage
        if (data.student && data.student.resumeAnalysis) {
          setProfile(data.student);
          setForm(data.student);
          setSuccess('Resume uploaded and analyzed successfully!');
          
          if (updateRes.ok) {
            const updatedData = await updateRes.json();
            setProfile(updatedData.student);
            setForm(updatedData.student);
            setSuccess('Resume uploaded and analyzed successfully!');
          }
        }
        
        if (data.requiresVerification) {
          setSuccess('Resume uploaded and analyzed. Changes require TPO verification before you can access job opportunities.');
        }
        setShowToast(true);
        
        if (onProfileUpdate) {
          onProfileUpdate();
        }
      } else {
        setError(data.error || 'Upload failed');
        setShowToast(true);
      }
    } catch (err) {
      setError(err.message || 'Upload or analysis failed');
      setShowToast(true);
    }
    setLoading(false);
  };

  // Save only social IDs (called when skipping upload or explicitly saving socials)
  const saveSocials = async () => {
    if (!user?.uid) return setError('Not authenticated');
    setLoading(true);
    setError(null);
    try {
      const payload = { githubId: form.githubId || null, linkedInId: form.linkedInId || null };
      const res = await fetch(`http://localhost:8000/api/students/${user.uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && !data.error) {
        setProfile(data);
        setForm(data);
        setSuccess('Social IDs saved');
        setShowToast(true);
        return true;
      } else {
        setError(data.error || 'Save failed');
        setShowToast(true);
        return false;
      }
    } catch (err) {
      setError('Save failed');
      setShowToast(true);
      return false;
    } finally {
      setLoading(false);
    }
  };


    if (loading) return <div>Loading...</div>;
    // Show toast for errors or success
    {showToast && (error || success) && (
      <div className={`fixed bottom-4 right-4 ${error ? 'bg-red-500' : 'bg-green-500'} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-slide-up z-50`}>
        {error ? <span>❌</span> : <span>✅</span>}
        <span>{error || success}</span>
        <button className="ml-2" onClick={() => { setShowToast(false); setError(null); setSuccess(null); }}>&times;</button>
      </div>
    )}
    if (!profile) return <div>No profile found.</div>;

  return (
    <div className="max-w-xl mx-auto p-6 bg-white rounded-xl shadow-md mt-8">
      <h2 className="text-2xl font-bold mb-4">My Profile</h2>
      {success && <div className="text-green-600 mb-2">{success}</div>}
      <div className="mb-4">
        <div className={`inline-block px-3 py-1 rounded ${step===1 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>Step 1: Upload</div>
        <div className={`inline-block ml-2 px-3 py-1 rounded ${step===2 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>Step 2: Profile</div>
      </div>
      {step === 1 ? (
        <div>
          <h3 className="text-lg font-medium mb-2">Upload Resume & Social IDs</h3>
          <div>
            <label className="block font-medium">LinkedIn ID</label>
            <input name="linkedInId" value={form.linkedInId || ''} onChange={handleChange} className="w-full border rounded px-3 py-2" />
          </div>
          <div className="mt-2">
            <label className="block font-medium">GitHub ID</label>
            <input name="githubId" value={form.githubId || ''} onChange={handleChange} className="w-full border rounded px-3 py-2" />
          </div>
          <div className="mt-4">
            <label className="block font-medium">Upload Resume (PDF)</label>
            <input type="file" accept="application/pdf" onChange={handleFileChange} className="w-full" />
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={handleUploadResume} className="bg-indigo-600 text-white px-4 py-2 rounded">Upload Resume</button>
              {profile?.resumeFile && (
                <a href={`http://localhost:8000/api/students/${user.uid}/resume`} target="_blank" rel="noreferrer" className="text-blue-600 underline">View current resume</a>
              )}
            </div>
          </div>
          <div className="mt-4">
            <button onClick={async () => { const ok = await saveSocials(); setStep(2); }} className="bg-gray-500 text-white px-4 py-2 rounded">Save socials & go to profile</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block font-medium">Name</label>
            <input name="name" value={form.name || ''} onChange={handleChange} disabled={!editMode} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block font-medium">Email</label>
            <input name="email" value={form.email || ''} onChange={handleChange} disabled className="w-full border rounded px-3 py-2 bg-gray-100" />
          </div>
          <div>
            <label className="block font-medium">University</label>
            <input name="university" value={form.university || ''} onChange={handleChange} disabled={!editMode} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block font-medium">Branch</label>
            <select 
              name="branch" 
              value={form.branch || ''} 
              onChange={handleChange} 
              disabled={!editMode} 
              className="w-full border rounded px-3 py-2"
            >
              <option value="">Select Branch</option>
              <option value="Computer Science Engineering (CSE)">Computer Science Engineering (CSE)</option>
              <option value="Information Technology (IT)">Information Technology (IT)</option>
              <option value="Electronics and Communication Engineering (ECE)">Electronics and Communication Engineering (ECE)</option>
              <option value="Electrical Engineering (EE)">Electrical Engineering (EE)</option>
              <option value="Mechanical Engineering (MECH)">Mechanical Engineering (MECH)</option>
              <option value="Civil Engineering (CIVIL)">Civil Engineering (CIVIL)</option>
              <option value="Chemical Engineering (CHEM)">Chemical Engineering (CHEM)</option>
              <option value="Aerospace Engineering (AERO)">Aerospace Engineering (AERO)</option>
              <option value="Biotechnology (BT)">Biotechnology (BT)</option>
              <option value="Industrial Engineering (IE)">Industrial Engineering (IE)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium">Year of Graduation</label>
            <input name="year" type="number" min="2020" max="2030" value={form.year || ''} onChange={handleChange} disabled={!editMode} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block font-medium">Phone Number</label>
            <input name="phone" type="tel" value={form.phone || ''} onChange={handleChange} disabled={!editMode} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block font-medium">CGPA</label>
            <input name="cgpa" type="number" step="0.01" value={form.cgpa || ''} onChange={handleChange} disabled={!editMode} className="w-full border rounded px-3 py-2" />
          </div>
          {/* Resume Analysis Results Section */}
          <div className="mt-8 bg-gray-50 p-4 rounded-lg">
            <h3 className="text-xl font-semibold mb-4">Resume Analysis Results</h3>
            
            {/* Skills Section */}
            <div className="mb-6">
              <h4 className="text-lg font-medium mb-2">Technical Skills</h4>
              {profile.resumeAnalysis?.skills?.skillsByCategory ? (
                Object.entries(profile.resumeAnalysis.skills.skillsByCategory).map(([category, skills]) => (
                  <div key={category} className="mb-4">
                    <h5 className="text-sm font-medium text-gray-700 capitalize mb-1">{category.replace(/_/g, ' ')}</h5>
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill) => (
                        <span key={skill.name} 
                              className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-1">
                          {skill.name}
                          {skill.level && (
                            <span className="text-xs bg-blue-200 px-1 rounded-full">{skill.level}</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 italic">No analyzed skills available yet. Upload your resume to analyze skills.</p>
              )}
            </div>

            {/* Technical Interests Section */}
            <div className="mb-6">
              <h4 className="text-lg font-medium mb-2">Technical Interests</h4>
              {profile.resumeAnalysis?.interests?.technicalInterests ? (
                <div className="flex flex-wrap gap-2">
                  {profile.resumeAnalysis.interests.technicalInterests.map((interest) => (
                    <span key={interest.name} 
                          className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm flex items-center gap-1">
                      {interest.name}
                      <span className="text-xs bg-green-200 px-1 rounded-full">{interest.depthLevel}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 italic">No analyzed interests available yet. Upload your resume to analyze interests.</p>
              )}
            </div>

            {/* GitHub Profile Section */}
            {profile.resumeAnalysis?.githubProfile && (
              <div className="mb-6">
                <h4 className="text-lg font-medium mb-2">GitHub Profile Analysis</h4>
                <div className="bg-white p-3 rounded border">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Repositories</p>
                      <p className="font-medium">{profile.resumeAnalysis.githubProfile.totalRepos}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Stars</p>
                      <p className="font-medium">{profile.resumeAnalysis.githubProfile.totalStars}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Languages</p>
                      <div className="flex flex-wrap gap-1">
                        {Object.keys(profile.resumeAnalysis.githubProfile.languages || {}).map(lang => (
                          <span key={lang} className="text-xs bg-gray-100 px-2 py-1 rounded">{lang}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Topics</p>
                      <div className="flex flex-wrap gap-1">
                        {(profile.resumeAnalysis.githubProfile.topics || []).slice(0, 3).map(topic => (
                          <span key={topic} className="text-xs bg-gray-100 px-2 py-1 rounded">{topic}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Project Analysis Section */}
            {profile.resumeAnalysis?.interests?.projectAnalysis?.length > 0 && (
              <div>
                <h4 className="text-lg font-medium mb-2">Project Analysis</h4>
                <div className="space-y-3">
                  {profile.resumeAnalysis.interests.projectAnalysis.map((project) => (
                    <div key={project.name} className="bg-white p-3 rounded border">
                      <h5 className="font-medium">{project.name}</h5>
                      <p className="text-sm text-gray-600 mb-2">{project.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {project.technologies.map((tech) => (
                          <span key={tech} className="text-xs bg-gray-100 px-2 py-1 rounded">{tech}</span>
                        ))}
                      </div>
                      <div className="mt-2 text-sm">
                        <span className="text-blue-600">Complexity: {project.complexityScore.toFixed(1)}</span>
                        <span className="mx-2">•</span>
                        <span className="text-green-600">Innovation: {project.innovationScore.toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Hidden original fields that are now controlled by analysis */}
          <div className="hidden">
            <input name="resumeSkills" value={form.resumeSkills ? form.resumeSkills.join(', ') : ''} readOnly />
            <input name="resumeInterests" value={form.resumeInterests ? form.resumeInterests.join(', ') : ''} readOnly />
            <input name="githubData" value={JSON.stringify(form.githubData || {})} readOnly />
          </div>
          <div className="flex gap-2 mt-4">
            {!editMode ? (
              <button type="button" onClick={() => setEditMode(true)} className="bg-blue-600 text-white px-4 py-2 rounded">Edit</button>
            ) : (
              <>
                <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded">Save</button>
                <button type="button" onClick={() => { setEditMode(false); setForm(profile); }} className="bg-gray-400 text-white px-4 py-2 rounded">Cancel</button>
              </>
            )}
          </div>
          <div className="mt-4">
            <h3 className="text-lg font-medium">Verification</h3>
            {profile.verified ? (
              <div className="text-green-600">Your profile is verified ✅</div>
            ) : profile.pendingVerification ? (
              <div className="text-yellow-600">Verification pending — waiting for TPO approval</div>
            ) : (
              <button onClick={async () => {
                setLoading(true);
                const res = await fetch(`http://localhost:8000/api/students/${user.uid}/request-verification`, { method: 'POST' });
                const data = await res.json();
                if (res.ok) { setProfile(data.student); setForm(data.student); setSuccess('Verification requested'); setShowToast(true); }
                else { setError(data.error || 'Request failed'); setShowToast(true); }
                setLoading(false);
              }} className="bg-indigo-600 text-white px-4 py-2 rounded">Request Verification</button>
            )}
          </div>
        </form>
      )}
    </div>
  );
};

export default StudentProfile;
