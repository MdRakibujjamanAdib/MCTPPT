import React, { useState, useEffect } from 'react';
import { Upload, X, Play, Link as LinkIcon, AlertCircle, ArrowLeft, FolderOpen, Link2, Check, AlertTriangle } from 'lucide-react';
import { createSession, isConfigured, checkSlugAvailability } from '../services/firebase';
import { openGooglePicker, loadPicker, getSlideData, getSlideThumbnails } from '../services/googlePicker';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../App';
import { LoadingSpinner } from './LoadingSpinner';

const SlideUploader: React.FC = () => {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slidesUrl, setSlidesUrl] = useState('');
  const [presentationId, setPresentationId] = useState('');
  const [totalSlides, setTotalSlides] = useState<number>(1);
  const [slideIds, setSlideIds] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Load Google Picker API on mount
    loadPicker().catch(err => console.error('Failed to load Google Picker:', err));
  }, []);

  // Auto-generate slug from title
  const checkSlugAvailabilityWrapper = async (slugToCheck: string) => {
    if (!slugToCheck) {
      setSlugAvailable(null);
      return;
    }
    setCheckingSlug(true);
    try {
      const available = await checkSlugAvailability(slugToCheck);
      console.log('Slug check for', slugToCheck, ':', available ? 'available' : 'taken');
      setSlugAvailable(available);
    } catch (err) {
      console.error('Failed to check slug:', err);
      setSlugAvailable(null);
    } finally {
      setCheckingSlug(false);
    }
  };

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    // Auto-generate slug: lowercase, replace spaces with hyphens, remove special chars
    const autoSlug = newTitle
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .substring(0, 50)
      .replace(/^-|-$/g, '');
    setSlug(autoSlug);
    if (autoSlug) checkSlugAvailabilityWrapper(autoSlug);
  };

  const handleSlugChange = (newSlug: string) => {
    const sanitized = newSlug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .slice(0, 50);
    setSlug(sanitized);
    if (sanitized) checkSlugAvailabilityWrapper(sanitized);
  };

  // Open Google Drive Picker
  const handlePickFromDrive = async () => {
    try {
      setError(null);
      const result = await openGooglePicker();
      
      if (result) {
        setTitle(result.name);
        setSlidesUrl(result.url);
        setPresentationId(result.id);
        
        // Auto-fetch slide count and IDs
        setIsFetching(true);
        const slideData = await getSlideData(result.id);
        setTotalSlides(slideData.count);
        setSlideIds(slideData.slideIds);
        setIsFetching(false);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to access Google Drive');
    }
  };

  // Auto-detect slide count when URL is pasted manually
  const handleUrlChange = async (url: string) => {
    setSlidesUrl(url);
    
    if (!url.trim()) {
      setTotalSlides(1);
      setPresentationId('');
      setSlideIds([]);
      return;
    }

    // Extract presentation ID
    const urlMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (!urlMatch) return;
    
    const id = urlMatch[1];
    setPresentationId(id);
    setIsFetching(true);
    
    try {
      // Try to get slide count and IDs via API
      const slideData = await getSlideData(id);
      setTotalSlides(slideData.count);
      setSlideIds(slideData.slideIds);
    } catch (err) {
      // Fallback to text export method for count only
      try {
        const response = await fetch(`https://docs.google.com/presentation/d/${id}/export/txt`);
        const text = await response.text();
        
        const slideMatches = text.match(/Slide \d+/gi);
        if (slideMatches && slideMatches.length > 0) {
          setTotalSlides(slideMatches.length);
        }
      } catch {
        console.error('Failed to auto-detect slide count');
      }
    } finally {
      setIsFetching(false);
    }
  };

  const handleCreateSession = async () => {
    if (!title.trim() || !slidesUrl.trim()) return;
    if (!slug.trim()) {
      setError('Please enter a custom URL slug');
      return;
    }
    if (!user) {
        setError("You must be logged in.");
        return;
    }

    setIsUploading(true);
    setError(null);

    try {
      // Slug availability already checked in real-time
      if (slugAvailable === false) {
        setError('This URL slug is already taken. Please choose another.');
        setIsUploading(false);
        return;
      }
      // Use the already extracted presentation ID or extract it from URL
      let id = presentationId;
      if (!id) {
        const urlMatch = slidesUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
        if (urlMatch) {
          id = urlMatch[1];
        } else {
          throw new Error("Invalid Google Slides URL. Please paste the full URL or pick from Drive.");
        }
      }

      // Create embed URL with start parameter for each slide
      const embedUrl = `https://docs.google.com/presentation/d/${id}/embed`;
      
      // Create individual iframe slides (one iframe per slide for navigation)
      let slides = [];
      
      // Use iframe-based approach with slide parameter
      slides = Array.from({ length: totalSlides }, (_, index) => ({
        url: `${embedUrl}?start=false&loop=false&delayms=3000&slide=${index + 1}`,
        order: index,
        id: `slide_${index}`,
        type: 'google-slides' as const,
        slideNumber: index + 1
      }));
      
      console.log('✓ Created iframe slides:', slides.length, 'slides');
      console.log('Sample URL:', slides[0]?.url);

      // Create session with slug
      const customId = user.displayName || "unknown";
      const sessionId = await createSession(title, slides, user.uid, customId, slug, totalSlides);
      
      // Save slug mapping in Firebase
      await fetch(`https://mct-ppt-default-rtdb.firebaseio.com/slugs/${slug}.json`, {
        method: 'PUT',
        body: JSON.stringify({ sessionId, userId: user.uid, createdAt: Date.now() })
      });

      // Redirect to Dashboard
      navigate('/');
      
    } catch (err) {
      console.error(err);
      setError("Failed to create session. Check connection.");
    } finally {
      setIsUploading(false);
    }
  };

  if (!isConfigured) {
    return (
      <div className="p-8 max-w-lg mx-auto bg-dark-800 rounded-xl border border-red-900 mt-10">
        <h2 className="text-xl font-bold text-red-500 flex items-center gap-2">
          <AlertCircle /> Configuration Missing
        </h2>
        <p className="mt-4 text-gray-300">
          Firebase credentials missing.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-4">
        <div className="max-w-2xl mx-auto">
            <Link to="/" className="inline-flex items-center text-gray-500 hover:text-white mb-6 transition">
                <ArrowLeft size={18} className="mr-1" /> Back to Dashboard
            </Link>

            <div className="p-6 bg-dark-900 rounded-2xl shadow-2xl border border-gray-800">
            <h2 className="text-2xl font-bold mb-6 text-white flex items-center gap-2">
                <Upload className="w-6 h-6 text-brand-500" />
                Upload Presentation
            </h2>

            <div className="space-y-6">
                <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Presentation Title</label>
                <input
                    type="text"
                    className="w-full bg-dark-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none transition"
                    placeholder="e.g., Project Alpha Overview"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                />
                </div>

                {/* Custom URL Slug */}
                <div className="bg-dark-800 border-2 border-brand-900/50 rounded-xl p-5">
                  <label className="block text-sm font-bold text-brand-400 mb-3 flex items-center gap-2">
                    <Link2 size={18} />
                    Custom URL Slug
                  </label>
                  <div className="relative">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-gray-500 text-sm">{window.location.origin}/#/</span>
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          className={`w-full bg-dark-900 border-2 rounded-lg px-4 py-3 pr-10 text-white font-mono text-sm outline-none transition ${
                            checkingSlug ? 'border-gray-600' :
                            slugAvailable === true ? 'border-green-500 focus:ring-2 focus:ring-green-500' :
                            slugAvailable === false ? 'border-red-500 focus:ring-2 focus:ring-red-500' :
                            'border-gray-700 focus:ring-2 focus:ring-brand-500'
                          }`}
                          placeholder="my-awesome-presentation"
                          value={slug}
                          onChange={(e) => handleSlugChange(e.target.value)}
                          pattern="[a-z0-9-]+"
                        />
                        {checkingSlug && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <LoadingSpinner />
                          </div>
                        )}
                        {!checkingSlug && slugAvailable === true && slug && (
                          <Check size={20} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />
                        )}
                        {!checkingSlug && slugAvailable === false && slug && (
                          <X size={20} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />
                        )}
                      </div>
                    </div>
                    {slugAvailable === false && slug && (
                      <div className="flex items-center gap-2 text-red-400 text-xs mt-2">
                        <AlertTriangle size={14} />
                        This URL is already taken. Try another slug.
                      </div>
                    )}
                    {slugAvailable === true && slug && (
                      <div className="flex items-center gap-2 text-green-400 text-xs mt-2">
                        <Check size={14} />
                        Perfect! This URL is available.
                      </div>
                    )}
                    <p className="text-xs text-gray-500 mt-3">
                      Share your presentation with a clean, memorable URL. Only lowercase letters, numbers, and hyphens.
                    </p>
                  </div>
                </div>

                <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Google Slides Presentation</label>
                
                {/* Pick from Drive Button */}
                <button
                  onClick={handlePickFromDrive}
                  className="w-full mb-3 py-3 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-lg flex items-center justify-center gap-2 transition"
                >
                  <FolderOpen size={20} />
                  Pick from Google Drive
                </button>

                <div className="text-center text-gray-500 text-sm my-2">OR</div>

                <div className="space-y-2">
                    <div className="relative">
                    <input
                    type="url"
                    className="w-full bg-dark-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none transition"
                    placeholder="https://docs.google.com/presentation/d/your-id/edit"
                    value={slidesUrl}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    />
                    {isFetching && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <LoadingSpinner />
                        </div>
                    )}
                    </div>
                    <p className="text-xs text-gray-500">Or paste your Google Slides link manually</p>
                    
                    {/* Important sharing notice */}
                    <div className="mt-3 p-3 bg-yellow-900/20 border border-yellow-600/30 rounded-lg">
                      <p className="text-xs text-yellow-400 font-medium flex items-center gap-2">
                        <AlertCircle size={14} />
                        <span>Important: Make sure your presentation is shared as <strong>"Anyone with the link can view"</strong></span>
                      </p>
                    </div>
                </div>
                </div>

                <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                    Number of Slides
                    {isFetching && <span className="text-brand-400 ml-2">(Auto-detecting...)</span>}
                </label>
                <input
                    type="number"
                    min="1"
                    className="w-full bg-dark-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none transition"
                    placeholder="e.g., 10"
                    value={totalSlides}
                    onChange={(e) => setTotalSlides(parseInt(e.target.value) || 1)}
                />
                <p className="text-xs text-gray-500 mt-1">Auto-detected from your presentation. You can adjust if needed.</p>
                </div>

                {error && (
                <div className="p-3 bg-red-900/20 border border-red-900 rounded text-red-200 text-sm">
                    {error}
                </div>
                )}

                <button
                onClick={handleCreateSession}
                disabled={isUploading || !title || !slidesUrl}
                className={`w-full py-4 rounded-xl font-bold text-lg flex justify-center items-center gap-2 transition ${
                    isUploading || !title || !slidesUrl
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    : 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/50'
                }`}
                >
                {isUploading ? <LoadingSpinner /> : (
                    <>
                    <Play className="fill-current" />
                    Create Session
                    </>
                )}
                </button>
            </div>
            </div>
        </div>
    </div>
  );
};

export default SlideUploader;