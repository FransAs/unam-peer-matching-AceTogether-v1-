'use client';
import RequireTutorApproved from '../../../components/RequireTutorApproved';

export default function PeerTutoringPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-5xl">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Peer Tutoring</h1>
        <p className="text-gray-600 mb-6">Tools and features for tutors.</p>

        <RequireTutorApproved>
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Tutor tools</h2>
            <p className="text-sm text-gray-700">You are approved to offer tutoring. Build out your tutoring features here.</p>
            {/* Add tutor-only functionality/components here */}
          </div>
        </RequireTutorApproved>
      </div>
    </div>
  );
}
