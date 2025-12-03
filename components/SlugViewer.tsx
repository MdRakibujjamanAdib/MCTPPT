import React, { useEffect, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { LoadingSpinner } from './LoadingSpinner';

const SlugViewer: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchSessionFromSlug = async () => {
      try {
        const response = await fetch(`https://mct-ppt-default-rtdb.firebaseio.com/slugs/${slug}.json`);
        const data = await response.json();
        
        if (data && data.sessionId) {
          setSessionId(data.sessionId);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Failed to fetch session from slug:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchSessionFromSlug();
    }
  }, [slug]);

  if (loading) {
    return (
      <div className="h-screen w-screen bg-black flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !sessionId) {
    return (
      <div className="h-screen w-screen bg-black flex flex-col items-center justify-center text-gray-500 gap-4">
        <h1 className="text-2xl font-bold">404</h1>
        <p>Presentation not found</p>
        <p className="text-sm text-gray-600">The URL "/{slug}" doesn't exist</p>
      </div>
    );
  }

  // Redirect to the actual viewer with the session ID
  return <Navigate to={`/view/${sessionId}`} replace />;
};

export default SlugViewer;
