export interface Slide {
  id: string;
  url: string;
  order: number;
  type?: 'google-slides' | 'image';
  slideIds?: string[]; // Array of Google Slides object IDs for navigation
}

export interface PresentationSession {
  id: string;
  userId: string; // Added to link to user
  customId: string; // The user's 10-digit ID
  title: string;
  currentSlideIndex: number;
  totalSlides: number;
  slides: Slide[];
  createdAt: number;
  status: 'active' | 'ended';
  slug?: string; // Custom URL slug for the presentation
}

export interface SlideDeckInput {
  title: string;
  files: File[];
}

export interface UserProfile {
  uid: string;
  email: string;
  customId: string; // 10-digit ID
}

export enum ConnectionStatus {
  DISCONNECTED,
  CONNECTING,
  CONNECTED,
  ERROR
}