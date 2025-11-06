import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';

export interface UserMatch {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  yearOfStudy: string;
  faculty: string;
  commonModules: string[];
  matchScore: number;
}

export const findMatches = async (currentUserId: string, userModules: string[]): Promise<UserMatch[]> => {
  try {
    // Get all users except current user
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('__name__', '!=', currentUserId));
    const querySnapshot = await getDocs(q);

    const matches: UserMatch[] = [];

    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      const userModulesData = userData.modules || [];
      
      // Find common modules
      const commonModules = userModulesData
        .filter((module: any) => userModules.includes(module.code))
        .map((module: any) => module.code);

      // Calculate match score (simple version: number of common modules)
      const matchScore = commonModules.length;

      if (matchScore > 0) {
        matches.push({
          id: doc.id,
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          role: userData.role || '',
          yearOfStudy: userData.yearOfStudy || '',
          faculty: userData.faculty || '',
          commonModules,
          matchScore
        });
      }
    });

    // Sort by match score (highest first)
    return matches.sort((a, b) => b.matchScore - a.matchScore);
    
  } catch (error) {
    console.error('Error finding matches:', error);
    return [];
  }
};

// New: find tutors by module overlap (only tutors, optionally approved)
export const findTutorsByModules = async (
  currentUserId: string,
  userModules: string[],
  options?: { requireApproved?: boolean }
): Promise<UserMatch[]> => {
  try {
    const usersRef = collection(db, 'users');
    // We filter on role == 'tutor' and exclude current user; Firestore can't combine __name__ != with role in a single query efficiently,
    // so we fetch tutors and filter client-side for currentUserId.
    const q = query(usersRef, where('role', '==', 'tutor'));
    const querySnapshot = await getDocs(q);

    const tutors: UserMatch[] = [];

    querySnapshot.forEach((docSnap) => {
      if (docSnap.id === currentUserId) return;
      const userData: any = docSnap.data();
      if (options?.requireApproved && !userData.tutorApproved) return;

      const tutorModules = (userData.modules || []) as Array<{ code: string; name: string }>;
      const commonModules = tutorModules
        .filter(m => userModules.includes(m.code))
        .map(m => m.code);

      const matchScore = commonModules.length;
      if (matchScore > 0) {
        tutors.push({
          id: docSnap.id,
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          role: userData.role || 'tutor',
          yearOfStudy: userData.yearOfStudy || '',
          faculty: userData.faculty || '',
          commonModules,
          matchScore
        });
      }
    });

    return tutors.sort((a, b) => b.matchScore - a.matchScore);
  } catch (e) {
    console.error('Error finding tutors:', e);
    return [];
  }
};
