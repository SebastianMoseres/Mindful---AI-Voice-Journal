export interface JournalEntry {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  content: string;
  mood?: string;
  tags?: string[];
  reflection?: string; // AI generated reflection
  image?: string; // Base64 encoded image
  lastUpdated: number;
}

export interface AnalysisResult {
  mood: string;
  tags: string[];
  reflection: string;
}

export enum AppView {
  CALENDAR = 'CALENDAR',
  ENTRY = 'ENTRY',
}

export const MOODS = [
  'Happy',
  'Sad',
  'Anxious',
  'Content',
  'Excited',
  'Neutral',
  'Grateful',
  'Tired'
];

// Extend Window for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}