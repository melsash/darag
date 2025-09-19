import { DaraStudent } from '../types/dara-id';

const STORAGE_KEY = 'daraGame_students';

// Save student data to localStorage
export function saveStudentData(student: DaraStudent): void {
  try {
    const existingStudents = getStoredStudents();
    const updatedStudents = {
      ...existingStudents,
      [student.daraId]: student
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedStudents));
    console.log('Student data saved:', student.daraId);
  } catch (error) {
    console.error('Failed to save student data:', error);
  }
}

// Get all stored students
export function getStoredStudents(): Record<string, DaraStudent> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('Failed to get stored students:', error);
    return {};
  }
}

// Get student by Dara ID
export function getStudentByDaraId(daraId: string): DaraStudent | null {
  try {
    const students = getStoredStudents();
    return students[daraId] || null;
  } catch (error) {
    console.error('Failed to get student by Dara ID:', error);
    return null;
  }
}

// Authenticate student with Dara ID and passcode
export function authenticateStudent(daraId: string, passcode: string): DaraStudent | null {
  try {
    const student = getStudentByDaraId(daraId);
    if (student && student.passcode === passcode) {
      // Update last active time
      const updatedStudent = {
        ...student,
        lastActiveAt: new Date().toISOString()
      };
      saveStudentData(updatedStudent);
      return updatedStudent;
    }
    return null;
  } catch (error) {
    console.error('Failed to authenticate student:', error);
    return null;
  }
}

// Check if student exists
export function studentExists(daraId: string): boolean {
  return getStudentByDaraId(daraId) !== null;
}

// Update student data
export function updateStudentData(daraId: string, updates: Partial<DaraStudent>): boolean {
  try {
    const student = getStudentByDaraId(daraId);
    if (student) {
      const updatedStudent = {
        ...student,
        ...updates,
        lastActiveAt: new Date().toISOString()
      };
      saveStudentData(updatedStudent);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to update student data:', error);
    return false;
  }
}


