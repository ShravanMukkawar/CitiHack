import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const StudentProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [editMode, setEditMode] = useState(true);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showToast, setShowToast] = useState(false);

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
        setProfile(data);
        setSuccess('Profile updated successfully');
        setShowToast(true);
        setEditMode(false);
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
          <label className="block font-medium">CGPA</label>
          <input name="cgpa" type="number" step="0.01" value={form.cgpa || ''} onChange={handleChange} disabled={!editMode} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block font-medium">Resume Skills</label>
          <input name="resumeSkills" value={form.resumeSkills ? form.resumeSkills.join(', ') : ''} onChange={e => setForm({ ...form, resumeSkills: e.target.value.split(',').map(s => s.trim()) })} disabled={!editMode} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block font-medium">Resume Interests</label>
          <input name="resumeInterests" value={form.resumeInterests ? form.resumeInterests.join(', ') : ''} onChange={e => setForm({ ...form, resumeInterests: e.target.value.split(',').map(s => s.trim()) })} disabled={!editMode} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block font-medium">GitHub Data</label>
          <textarea name="githubData" value={form.githubData ? JSON.stringify(form.githubData, null, 2) : ''} onChange={e => setForm({ ...form, githubData: JSON.parse(e.target.value) })} disabled={!editMode} className="w-full border rounded px-3 py-2" />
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
      </form>
    </div>
  );
};

export default StudentProfile;
