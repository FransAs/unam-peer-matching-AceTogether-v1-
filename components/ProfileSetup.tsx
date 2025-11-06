'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useRouter } from 'next/navigation';

// Add prop interface for editing mode
interface ProfileSetupProps {
  isEditing?: boolean;
}

export default function ProfileSetup({ isEditing = false }: ProfileSetupProps) {
  const { currentUser } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true); // ← Changed to true initially
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    gender: '',
    role: 'student',
    modules: [{ code: '', name: '' }],
    yearOfStudy: '',
    courseName: '',
    faculty: '',
    bio: '',
    profilePicture: ''
  });

  // Fetch existing profile data if available
  useEffect(() => {
    const fetchProfile = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, 'users', currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setFormData(prev => ({
              ...prev,
              ...data,
              modules: data.modules || [{ code: '', name: '' }]
            }));
          }
        } catch (error) {
          console.error('Error fetching profile:', error);
        } finally {
          setLoading(false); // ← Ensure loading stops even if there's an error
        }
      }
    };

    fetchProfile();
  }, [currentUser]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleModuleChange = (index: number, field: string, value: string) => {
    const updatedModules = [...formData.modules];
    updatedModules[index] = { ...updatedModules[index], [field]: value };
    setFormData(prev => ({ ...prev, modules: updatedModules }));
  };

  const addModule = () => {
    setFormData(prev => ({
      ...prev,
      modules: [...prev.modules, { code: '', name: '' }]
    }));
  };

  const removeModule = (index: number) => {
    if (formData.modules.length > 1) {
      const updatedModules = formData.modules.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, modules: updatedModules }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setSaving(true);
    try {
      // Clean modules array (remove empty entries)
      const cleanedModules = formData.modules.filter(module => 
        module.code.trim() !== '' && module.name.trim() !== ''
      );

      await updateDoc(doc(db, 'users', currentUser.uid), {
        ...formData,
        modules: cleanedModules,
        profileCompleted: true,
        updatedAt: new Date()
      });

      alert(isEditing ? 'Profile updated successfully!' : 'Profile created successfully!'); // ← Dynamic success message
      router.push('/dashboard');
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Error updating profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
        <p className="ml-3 text-gray-600">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      {/* ← Dynamic title based on editing mode */}
      <h2 className="text-2xl font-bold text-center mb-6 text-red-600">
        {isEditing ? 'Edit Your Profile' : 'Complete Your Profile'}
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">First Name(s)*</label>
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Last Name*</label>
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              required
            />
          </div>
        </div>

        {/* Gender */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Gender*</label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            required
          >
            <option value="">Select Gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
            <option value="prefer-not-to-say">Prefer not to say</option>
          </select>
        </div>

        {/* Role */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Role*</label>
          <select
            name="role"
            value={formData.role}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            required
          >
            <option value="student">Student</option>
            <option value="tutor">Tutor</option>
            <option value="study-group">Study Group</option>
          </select>
        </div>

        {/* Year of Study */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Year of Study*</label>
          <select
            name="yearOfStudy"
            value={formData.yearOfStudy}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            required
          >
            <option value="">Select Year</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
            <option value="Graduate">Graduate</option>
          </select>
        </div>

        {/* Course Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Name of Course*</label>
          <input
            type="text"
            name="courseName"
            value={formData.courseName}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder="e.g., Computer Science, Business Administration"
            required
          />
        </div>

        {/* Faculty */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Faculty*</label>
          <select
            name="faculty"
            value={formData.faculty}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            required
          >
            <option value="">Select Faculty</option>
            <option value="Faculty of Agriculture, Engineering & Natural Sciences">
              Faculty of Agriculture, Engineering & Natural Sciences
            </option>
            <option value="Faculty of Commerce, Management & Law">
              Faculty of Commerce, Management & Law
            </option>
            <option value="Faculty of Education & Human Sciences">
              Faculty of Education & Human Sciences
            </option>
            <option value="Faculty of Health Sciences & Veterinary Medicine">
              Faculty of Health Sciences & Veterinary Medicine
            </option>
          </select>
        </div>

        {/* Modules */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Modules*</label>
          {formData.modules.map((module, index) => (
            <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
              <input
                type="text"
                placeholder="Module Code (e.g., CSC101)"
                value={module.code}
                onChange={(e) => handleModuleChange(index, 'code', e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                required
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Module Name"
                  value={module.name}
                  onChange={(e) => handleModuleChange(index, 'name', e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                  required
                />
                {formData.modules.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeModule(index)}
                    className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addModule}
            className="mt-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
          >
            + Add another Module
          </button>
        </div>

        {/* Bio */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Short Bio / About Me</label>
          <textarea
            name="bio"
            value={formData.bio}
            onChange={handleInputChange}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder="Tell others about yourself, your study habits, what you're looking for..."
          />
        </div>

        {/* Profile Picture (Optional) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Profile Picture (Optional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              // You'll need to implement image upload to Firebase Storage
              console.log('Image upload would be implemented here');
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        {/* ← Dynamic button text based on editing mode */}
        <button
          type="submit"
          disabled={saving}
          className={`w-full py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors ${
            saving ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {saving ? 'Saving...' : (isEditing ? 'Update Profile' : 'Complete Profile')}
        </button>
      </form>
    </div>
  );
}