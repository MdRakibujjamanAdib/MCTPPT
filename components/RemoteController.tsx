import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { subscribeToSession, updateSlideIndex } from '../services/firebase';
import { PresentationSession } from '../types';
import { ChevronUp, ChevronDown, Share2, MessageSquareQuote, Info, Power, ArrowLeft } from 'lucide-react';
import { LoadingSpinner } from './LoadingSpinner';
import { getSpeakerTip } from '../services/geminiService';

const RemoteController: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<PresentationSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [tip, setTip] = useState<string | null>(null);
  const [gettingTip, setGettingTip] = useState(false);
  
  useEffect(() => {
    if (!sessionId) return;
    console.log('Remote: Connecting to session', sessionId);
    const unsubscribe = subscribeToSession(sessionId, (data) => {
      console.log('Remote: Received session update', data);
      setSession(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [sessionId]);

  const handleNext = () => {
    if (session && session.currentSlideIndex < session.totalSlides - 1) {
      const newIndex = session.currentSlideIndex + 1;
      console.log('Remote: Going to slide', newIndex);
      updateSlideIndex(session.id, newIndex);
      setTip(null);
    }
  };

  const handlePrev = () => {
    if (session && session.currentSlideIndex > 0) {
      const newIndex = session.currentSlideIndex - 1;
      console.log('Remote: Going to slide', newIndex);
      updateSlideIndex(session.id, newIndex);
      setTip(null);
    }
  };

  const copyViewerLink = () => {
    const url = `${window.location.origin}/#/view/${sessionId}`;
    navigator.clipboard.writeText(url);
    // Simple visual feedback could be added here
    alert("Viewer link copied!");
  };

  const fetchAiTip = async () => {
    if (!session) return;
    setGettingTip(true);
    const context = `Slide ${session.currentSlideIndex + 1}: ${session.title}`;
    const aiTip = await getSpeakerTip(context);
    setTip(aiTip);
    setGettingTip(false);
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-black"><LoadingSpinner /></div>;
  if (!session) return <div className="h-screen flex items-center justify-center bg-black text-white">Session not found</div>;

  const currentIndex = Math.min(session.currentSlideIndex, session.slides.length - 1);
  const currentSlide = session.slides[currentIndex];
  const nextSlide = session.slides[currentIndex + 1];
  const isGoogleSlides = currentSlide?.type === 'google-slides';
  
  // For Google Slides, use actual slide IDs if available
  let currentSlideUrl = currentSlide?.url;
  let nextSlideUrl = nextSlide?.url;
  
  if (isGoogleSlides && currentSlide?.slideIds && currentSlide.slideIds.length > 0) {
    const currentSlideId = currentSlide.slideIds[session.currentSlideIndex];
    if (currentSlideId) {
      currentSlideUrl = `${currentSlide.url}?start=false&loop=false&delayms=3000#slide=id.${currentSlideId}`;
    }
    
    if (session.currentSlideIndex < session.totalSlides - 1) {
      const nextSlideId = currentSlide.slideIds[session.currentSlideIndex + 1];
      if (nextSlideId) {
        nextSlideUrl = `${currentSlide.url}?start=false&loop=false&delayms=3000#slide=id.${nextSlideId}`;
      }
    }
  }

  return (
    <div className="h-screen flex flex-col bg-black text-white overflow-hidden font-sans">
      
      {/* 1. Header (Compact) */}
      <div className="flex-none h-14 bg-dark-900 border-b border-gray-800 flex justify-between items-center px-4 z-20">
        <button 
          onClick={() => navigate('/')}
          className="p-2 hover:bg-dark-800 rounded-lg transition flex items-center gap-2 text-gray-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          <span className="text-xs font-medium">Back</span>
        </button>
        <div className="flex flex-col overflow-hidden items-center">
          <h1 className="font-bold text-sm text-gray-200 truncate pr-2">{session.title}</h1>
          <span className="text-[10px] text-gray-500 font-mono tracking-wider">
            REMOTE CONNECTED
          </span>
        </div>
        <div className="flex gap-2">
           <button 
            onClick={fetchAiTip}
            disabled={gettingTip}
            className={`p-2 rounded-full transition ${gettingTip ? 'bg-purple-900/30 text-purple-700' : 'bg-purple-900/20 text-purple-400 hover:bg-purple-900/40'}`}
          >
            {gettingTip ? <LoadingSpinner /> : <MessageSquareQuote size={18} />}
          </button>
          <button 
            onClick={copyViewerLink}
            className="p-2 bg-dark-800 rounded-full text-brand-500 hover:bg-dark-700 transition"
          >
            <Share2 size={18} />
          </button>
        </div>
      </div>

      {/* 2. Previous Button (Top Control) */}
      <button
        onClick={handlePrev}
        disabled={session.currentSlideIndex === 0}
        className={`flex-1 flex flex-col items-center justify-center gap-1 transition-all active:bg-dark-800 border-b border-gray-900 ${
            session.currentSlideIndex === 0 ? 'text-gray-700' : 'text-gray-400 hover:text-white bg-dark-900'
        }`}
      >
        <ChevronUp size={48} />
        <span className="text-xs font-bold tracking-[0.2em] uppercase">Previous</span>
      </button>

      {/* 3. Slide Info Display (No Preview - Just Numbers) */}
      <div className="flex-none h-[28vh] flex bg-gradient-to-b from-dark-900 to-black border-y border-gray-800 relative">
        
        {/* Current Slide Info */}
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <div className="text-xs text-brand-500 font-bold tracking-widest uppercase">Current</div>
          <div className="text-7xl font-bold text-white tabular-nums">{session.currentSlideIndex + 1}</div>
          <div className="text-sm text-gray-500">of {session.totalSlides}</div>
        </div>

        {/* Divider */}
        <div className="w-px bg-gray-800"></div>

        {/* Next Slide Info */}
        <div className="flex-1 flex flex-col items-center justify-center gap-3 opacity-60">
          {session.currentSlideIndex < session.totalSlides - 1 ? (
            <>
              <div className="text-xs text-gray-500 font-bold tracking-widest uppercase">Next</div>
              <div className="text-5xl font-bold text-gray-400 tabular-nums">{session.currentSlideIndex + 2}</div>
            </>
          ) : (
            <>
              <Power size={32} className="text-gray-700 mb-2" />
              <div className="text-xs text-gray-600 uppercase tracking-wider">End</div>
            </>
          )}
        </div>

        {/* Tip Overlay */}
        {tip && (
            <div className="absolute inset-0 z-30 bg-black/90 backdrop-blur-sm p-6 flex flex-col items-center justify-center text-center animate-in fade-in duration-200" onClick={() => setTip(null)}>
                <MessageSquareQuote className="text-purple-500 mb-3" size={32} />
                <p className="text-purple-100 text-sm leading-relaxed font-medium">"{tip}"</p>
                <span className="mt-4 text-[10px] text-gray-500 uppercase tracking-widest">Tap to dismiss</span>
            </div>
        )}
      </div>

      {/* 4. Next Button (Bottom Control - Primary) */}
      <button
        onClick={handleNext}
        disabled={session.currentSlideIndex === session.totalSlides - 1}
        className={`flex-[1.5] flex flex-col items-center justify-center gap-1 transition-all active:bg-brand-700/20 ${
            session.currentSlideIndex === session.totalSlides - 1 
            ? 'text-gray-700 bg-black' 
            : 'text-brand-500 hover:text-brand-400 bg-brand-900/10'
        }`}
      >
        <ChevronDown size={64} strokeWidth={1.5} />
        <span className="text-sm font-bold tracking-[0.2em] uppercase">Next Slide</span>
      </button>

    </div>
  );
};

export default RemoteController;