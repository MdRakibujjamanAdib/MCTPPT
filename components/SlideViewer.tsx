import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { subscribeToSession } from '../services/firebase';
import { PresentationSession } from '../types';
import { LoadingSpinner } from './LoadingSpinner';
import { WifiOff, AlertCircle } from 'lucide-react';

const SlideViewer: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<PresentationSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [displayedSlideIndex, setDisplayedSlideIndex] = useState(0);
  const [nextSlideIndex, setNextSlideIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    const unsubscribe = subscribeToSession(sessionId, (data) => {
      console.log('Viewer: Received update, currentSlideIndex =', data?.currentSlideIndex);
      setSession(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [sessionId]);

  // Handle slide transitions - preload next slide in hidden iframe
  useEffect(() => {
    if (!session) return;
    
    const targetIndex = session.currentSlideIndex;
    
    if (targetIndex === displayedSlideIndex) {
      setNextSlideIndex(null);
      return;
    }
    
    // Start loading next slide in background
    setNextSlideIndex(targetIndex);
    
    // After a short delay, switch to the new slide
    const timer = setTimeout(() => {
      setDisplayedSlideIndex(targetIndex);
      setNextSlideIndex(null);
    }, 800); // Give iframe 800ms to load
    
    return () => clearTimeout(timer);
  }, [session?.currentSlideIndex, displayedSlideIndex]);

  if (loading) {
    return (
        <div className="h-screen w-screen bg-black flex items-center justify-center">
            <LoadingSpinner />
        </div>
    );
  }

  if (!session || !session.slides || session.slides.length === 0) {
    return (
        <div className="h-screen w-screen bg-black flex flex-col items-center justify-center text-gray-500">
            <WifiOff size={48} className="mb-4" />
            <p>Waiting for connection...</p>
        </div>
    );
  }

  const currentSlide = session.slides[displayedSlideIndex];
  const nextSlide = nextSlideIndex !== null ? session.slides[nextSlideIndex] : null;
  const isGoogleSlides = currentSlide?.type === 'google-slides';
  const currentPage = session.currentSlideIndex + 1;

  // Use the URL directly from the slide (already contains slide parameter)
  const slideUrl = currentSlide?.url || '';
  const nextSlideUrl = nextSlide?.url || '';
  
  console.log('Viewer: Displaying slide', displayedSlideIndex + 1, 'of', session.totalSlides, nextSlideIndex !== null ? `(loading ${nextSlideIndex + 1})` : '');

  return (
    <div className="h-screen w-screen bg-black flex items-center justify-center overflow-hidden relative">
      {/* Main Slide Display */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        {isGoogleSlides ? (
          <>
            {/* Current slide - always visible */}
            <iframe
              src={slideUrl}
              frameBorder="0"
              width="100%"
              height="100%"
              allowFullScreen={true}
              className="w-full h-full"
              key={`current-${displayedSlideIndex}`}
              title={`Slide ${displayedSlideIndex + 1}`}
            />
            {/* Next slide - preloading in background */}
            {nextSlide && (
              <iframe
                src={nextSlideUrl}
                frameBorder="0"
                width="100%"
                height="100%"
                allowFullScreen={true}
                className="w-full h-full absolute top-0 left-0 opacity-0 pointer-events-none"
                key={`next-${nextSlideIndex}`}
                title={`Preloading slide ${nextSlideIndex! + 1}`}
              />
            )}
          </>
        ) : (
          <img
            src={currentSlide?.url || ''}
            alt={`Slide ${currentPage}`}
            className="max-h-screen max-w-full object-contain"
            style={{ imageRendering: 'high-quality' }}
          />
        )}
      </div>

      {/* Footer Info */}
      <div className="absolute bottom-4 left-0 right-0 text-center z-20 pointer-events-none">
          <p className="text-white/30 text-sm font-light tracking-widest uppercase">
              {session.title} • {session.currentSlideIndex + 1} / {session.totalSlides}
          </p>
      </div>
    </div>
  );
};

export default SlideViewer;