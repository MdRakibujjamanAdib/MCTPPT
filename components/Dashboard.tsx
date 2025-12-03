import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { subscribeToUserSessions, deleteSession } from '../services/firebase';
import { logoutUser, loginWithGoogle, getGoogleAccessToken } from '../services/auth';
import { useAuth } from '../App';
import { PresentationSession } from '../types';
import { Plus, MonitorPlay, Smartphone, Clock, LogOut, Copy, Check, Trash2 } from 'lucide-react';
import { LoadingSpinner } from './LoadingSpinner';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<PresentationSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    
    // Check if Google is connected
    setIsGoogleConnected(!!getGoogleAccessToken());
    
    const unsubscribe = subscribeToUserSessions(user.uid, (data) => {
      // Filter: Only show sessions from the last 7 days
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      const recentSessions = data
        .filter((s: PresentationSession) => s.createdAt > sevenDaysAgo)
        .sort((a, b) => b.createdAt - a.createdAt); // Newest first

      console.log('Dashboard sessions:', recentSessions.map(s => ({ title: s.title, slug: s.slug, id: s.id })));
      setSessions(recentSessions);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleConnectGoogle = async () => {
    setConnectingGoogle(true);
    try {
      await loginWithGoogle();
      setIsGoogleConnected(true);
    } catch (error) {
      console.error('Failed to connect Google:', error);
      alert('Failed to connect Google account. Please try again.');
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const handleCopySlug = (slug: string) => {
    const baseUrl = window.location.origin + '/#/';
    const fullUrl = baseUrl + slug;
    console.log('Copying slug URL:', fullUrl, 'Slug:', slug);
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const handleDeleteSession = async (session: PresentationSession) => {
    if (!confirm(`Delete "${session.title}"? This cannot be undone.`)) return;
    
    setDeletingId(session.id);
    try {
      await deleteSession(session.id, session.slug);
    } catch (error) {
      console.error('Failed to delete session:', error);
      alert('Failed to delete presentation. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <div className="h-screen bg-black flex justify-center items-center"><LoadingSpinner /></div>;

  const latestSession = sessions.length > 0 ? sessions[0] : null;

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-10 max-w-5xl mx-auto">
        <div>
            <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-purple-400">
                SlideCast
            </h1>
            <p className="text-gray-500 text-sm">ID: {user?.displayName}</p>
        </div>
        <div className="flex items-center gap-3">
          {!isGoogleConnected && (
            <button 
              onClick={handleConnectGoogle} 
              disabled={connectingGoogle}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-gray-100 text-gray-900 rounded-lg transition text-sm font-semibold"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              {connectingGoogle ? 'Connecting...' : 'Connect Google'}
            </button>
          )}
          <button onClick={handleLogout} className="p-2 bg-dark-800 rounded-full hover:bg-red-900/20 hover:text-red-500 transition">
              <LogOut size={20} />
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto">
        
        {/* Main 2-Card Interface for Latest Presentation */}
        {latestSession ? (
          <div className="mb-12">
             <div className="flex items-center justify-between mb-4">
                 <h2 className="text-xl font-semibold flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    Current Presentation
                 </h2>
                 <div className="flex items-center gap-3">
                   <span className="text-xs text-gray-500 uppercase tracking-widest">{latestSession.title}</span>
                   {latestSession.slug && (
                     <button
                       onClick={() => handleCopySlug(latestSession.slug!)}
                       className="flex items-center gap-2 px-3 py-1.5 bg-dark-800 hover:bg-dark-700 border border-gray-700 rounded-lg text-xs text-gray-300 transition"
                     >
                       {copiedSlug === latestSession.slug ? (
                         <>
                           <Check size={14} className="text-green-400" />
                           Copied!
                         </>
                       ) : (
                         <>
                           <Copy size={14} />
                           /{latestSession.slug}
                         </>
                       )}
                     </button>
                   )}
                 </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Card 1: Show Presentation */}
                <Link to={`/view/${latestSession.id}`} className="group relative h-64 bg-dark-900 border border-gray-800 rounded-2xl p-6 flex flex-col justify-between hover:border-brand-500 transition-all shadow-lg hover:shadow-brand-900/20 overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition">
                        <MonitorPlay size={120} />
                    </div>
                    <div className="relative z-10">
                        <div className="p-3 bg-blue-900/30 w-fit rounded-lg text-blue-400 mb-4">
                            <MonitorPlay size={32} />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">Show Presentation</h3>
                        <p className="text-gray-400 text-sm">Open the viewer on the projector or main screen.</p>
                    </div>
                    <div className="flex items-center text-brand-400 font-medium group-hover:translate-x-2 transition">
                        Launch Viewer &rarr;
                    </div>
                </Link>

                {/* Card 2: Remote Control */}
                <Link to={`/remote/${latestSession.id}`} className="group relative h-64 bg-dark-900 border border-gray-800 rounded-2xl p-6 flex flex-col justify-between hover:border-purple-500 transition-all shadow-lg hover:shadow-purple-900/20 overflow-hidden">
                     <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition">
                        <Smartphone size={120} />
                    </div>
                    <div className="relative z-10">
                        <div className="p-3 bg-purple-900/30 w-fit rounded-lg text-purple-400 mb-4">
                            <Smartphone size={32} />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">Remote Control</h3>
                        <p className="text-gray-400 text-sm">Control the slides from your mobile device.</p>
                    </div>
                    <div className="flex items-center text-purple-400 font-medium group-hover:translate-x-2 transition">
                        Open Remote &rarr;
                    </div>
                </Link>
             </div>
          </div>
        ) : (
             <div className="mb-12 bg-dark-900 border border-gray-800 border-dashed rounded-2xl p-10 text-center">
                <div className="inline-block p-4 bg-dark-800 rounded-full mb-4">
                    <MonitorPlay size={40} className="text-gray-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-300">No Active Presentations</h3>
                <p className="text-gray-500 mt-2">Upload slides to get started.</p>
             </div>
        )}

        {/* Action Bar */}
        <div className="flex justify-center mb-16">
            <Link to="/create" className="flex items-center gap-3 px-8 py-4 bg-brand-600 hover:bg-brand-500 text-white rounded-full font-bold shadow-lg shadow-brand-900/50 transition-transform hover:scale-105">
                <Plus size={24} />
                Create New Presentation
            </Link>
        </div>

        {/* History List */}
        {sessions.length > 1 && (
            <div>
                <h3 className="text-lg font-semibold text-gray-400 mb-4 flex items-center gap-2">
                    <Clock size={18} /> Recent History (7 Days)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sessions.slice(1).map(session => (
                        <div key={session.id} className="bg-dark-900 border border-gray-800 rounded-xl p-4 hover:bg-dark-800 transition">
                            <div className="flex items-start justify-between mb-2">
                              <h4 className="font-bold text-gray-200 truncate flex-1">{session.title}</h4>
                              {session.slug && (
                                <button
                                  onClick={() => handleCopySlug(session.slug!)}
                                  className="ml-2 p-1 hover:bg-dark-700 rounded text-gray-500 hover:text-gray-300 transition"
                                  title="Copy slug URL"
                                >
                                  {copiedSlug === session.slug ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-1 mb-4">
                                {new Date(session.createdAt).toLocaleDateString()}
                                {session.slug && <span className="ml-2 text-brand-400">/{session.slug}</span>}
                            </p>
                            <div className="flex gap-2">
                                <Link to={`/view/${session.id}`} className="flex-1 py-2 text-center text-xs font-bold bg-dark-700 hover:bg-dark-600 rounded text-gray-300">
                                    View
                                </Link>
                                <Link to={`/remote/${session.id}`} className="flex-1 py-2 text-center text-xs font-bold bg-purple-900/20 hover:bg-purple-900/40 rounded text-purple-400">
                                    Remote
                                </Link>
                                <button
                                  onClick={() => handleDeleteSession(session)}
                                  disabled={deletingId === session.id}
                                  className="px-3 py-2 text-center text-xs font-bold bg-red-900/20 hover:bg-red-900/40 rounded text-red-400 hover:text-red-300 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Delete presentation"
                                >
                                  {deletingId === session.id ? '...' : <Trash2 size={14} />}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;