import React, { useState, useEffect, useRef } from 'react';
import { JournalEntry, MOODS } from '../types';
import { geminiService } from '../services/geminiService';
import { 
  Mic, 
  MicOff, 
  ArrowLeft, 
  Sparkles, 
  Save, 
  BrainCircuit, 
  Loader2, 
  Trash2,
  Calendar as CalendarIcon,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { format } from 'date-fns';

interface JournalEntryViewProps {
  date: string;
  initialEntry?: JournalEntry;
  onSave: (entry: JournalEntry) => void;
  onBack: () => void;
  onDelete: (date: string) => void;
}

// Helper to resize image
const resizeImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const scale = MAX_WIDTH / img.width;
        if (scale < 1) {
            canvas.width = MAX_WIDTH;
            canvas.height = img.height * scale;
        } else {
            canvas.width = img.width;
            canvas.height = img.height;
        }
        
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

export const JournalEntryView: React.FC<JournalEntryViewProps> = ({ 
  date, 
  initialEntry, 
  onSave, 
  onBack,
  onDelete
}) => {
  const [content, setContent] = useState(initialEntry?.content || '');
  const [image, setImage] = useState<string | undefined>(initialEntry?.image);
  const [mood, setMood] = useState<string | undefined>(initialEntry?.mood);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<{tags?: string[], reflection?: string}>({
    tags: initialEntry?.tags,
    reflection: initialEntry?.reflection
  });

  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
         let finalTranscript = '';

         for (let i = event.resultIndex; i < event.results.length; ++i) {
           if (event.results[i].isFinal) {
             finalTranscript += event.results[i][0].transcript + ' ';
           }
         }
         
         if (finalTranscript) {
            setContent(prev => prev + finalTranscript);
         }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
         if (isListening) {
             setIsListening(false);
         }
      };
    }
  }, [isListening]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      setContent(prev => prev + (prev.length > 0 && !prev.endsWith(' ') ? ' ' : ''));
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const handleRefine = async () => {
    if (!content.trim()) return;
    setIsProcessing(true);
    try {
      const refined = await geminiService.refineText(content);
      setContent(refined);
    } catch (err) {
      alert("Failed to refine text. Please check your connection.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!content.trim()) return;
    setIsAnalyzing(true);
    try {
      const result = await geminiService.analyzeEntry(content);
      // We keep manual mood if set, otherwise use AI mood
      if (!mood) setMood(result.mood);
      setAnalysis({ tags: result.tags, reflection: result.reflection });
      
      const entry: JournalEntry = {
        id: initialEntry?.id || crypto.randomUUID(),
        date,
        content,
        mood: mood || result.mood,
        tags: result.tags,
        reflection: result.reflection,
        image,
        lastUpdated: Date.now()
      };
      onSave(entry);
    } catch (err) {
      console.error(err);
      alert("Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualSave = () => {
    const entry: JournalEntry = {
      id: initialEntry?.id || crypto.randomUUID(),
      date,
      content,
      mood: mood, // Use state mood
      tags: analysis.tags,
      reflection: analysis.reflection,
      image,
      lastUpdated: Date.now()
    };
    onSave(entry);
  };

  const handleDelete = () => {
      if(confirm('Are you sure you want to delete this entry?')) {
          onDelete(date);
          onBack();
      }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
          const resized = await resizeImage(file);
          setImage(resized);
      } catch (err) {
          alert("Error processing image.");
      }
  };

  // Safe date parsing to avoid timezone off-by-one errors
  const formattedDate = React.useMemo(() => {
    if (!date) return '';
    const [y, m, d] = date.split('-').map(Number);
    // Create date in local time
    const localDate = new Date(y, m - 1, d);
    return format(localDate, 'EEEE, MMMM do, yyyy');
  }, [date]);

  return (
    <div className="min-h-screen flex flex-col items-center py-8 px-4 animate-in slide-in-from-bottom-4 duration-500 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100">
      
      {/* Header */}
      <div className="w-full max-w-3xl flex items-center justify-between mb-8">
        <button 
          onClick={onBack}
          className="p-2 rounded-full hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400 transition-colors flex items-center gap-2"
        >
          <ArrowLeft size={20} />
          <span className="hidden sm:inline font-medium">Back</span>
        </button>
        <div className="flex items-center gap-2 text-stone-400 dark:text-stone-500">
             <CalendarIcon size={16} />
             <span className="text-sm font-semibold tracking-wide uppercase">{formattedDate}</span>
        </div>
        <div className="flex gap-2">
            {initialEntry && (
                <button onClick={handleDelete} className="p-2 text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors">
                    <Trash2 size={20} />
                </button>
            )}
            <button 
                onClick={handleManualSave}
                className="flex items-center gap-2 px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-full hover:bg-stone-800 dark:hover:bg-stone-200 transition-all shadow-md active:scale-95"
            >
                <Save size={18} />
                <span className="hidden sm:inline">Save</span>
            </button>
        </div>
      </div>

      {/* Main Editor */}
      <div className="w-full max-w-3xl relative mb-24">
        
        {/* Toolbar */}
        <div className="absolute top-0 right-0 -mt-12 md:mt-0 md:right-[-60px] flex md:flex-col gap-3 z-10">
             {/* Mic Button */}
            <button 
              onClick={toggleListening}
              className={`
                p-3 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center border border-stone-100 dark:border-stone-800
                ${isListening 
                  ? 'bg-red-500 text-white animate-pulse ring-4 ring-red-200 dark:ring-red-900' 
                  : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:scale-110'}
              `}
              title="Toggle Voice Input"
            >
              {isListening ? <MicOff size={24} /> : <Mic size={24} />}
            </button>

            {/* AI Refine Button */}
            <button 
              onClick={handleRefine}
              disabled={isProcessing || !content}
              className={`
                p-3 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center bg-white dark:bg-stone-800 border border-stone-100 dark:border-stone-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:scale-110
                ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}
              `}
              title="Refine Text with AI"
            >
              {isProcessing ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
            </button>

             {/* Add Image Button */}
             <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-3 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center bg-white dark:bg-stone-800 border border-stone-100 dark:border-stone-800 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/30 hover:scale-110"
              title="Add Photo"
            >
              <ImageIcon size={24} />
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                className="hidden" 
            />

            {/* AI Analyze Button */}
            <button 
              onClick={handleAnalyze}
              disabled={isAnalyzing || !content}
              className={`
                p-3 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center bg-white dark:bg-stone-800 border border-stone-100 dark:border-stone-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 hover:scale-110
                ${isAnalyzing ? 'opacity-50 cursor-not-allowed' : ''}
              `}
              title="Analyze & Reflect"
            >
              {isAnalyzing ? <Loader2 size={24} className="animate-spin" /> : <BrainCircuit size={24} />}
            </button>
        </div>

        {/* Content Area */}
        <div className="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-800 overflow-hidden">
            {/* Image Preview */}
            {image && (
                <div className="relative w-full h-64 md:h-80 bg-stone-100 dark:bg-stone-800">
                    <img src={image} alt="Journal attachment" className="w-full h-full object-cover" />
                    <button 
                        onClick={() => setImage(undefined)}
                        className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors backdrop-blur-sm"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <textarea 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tap the microphone to speak, or start typing..."
            className="w-full min-h-[50vh] p-8 bg-transparent text-lg md:text-xl text-stone-800 dark:text-stone-200 leading-relaxed serif resize-none focus:outline-none"
            />
        </div>

        {/* Mood Tracker */}
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-2">
            <h3 className="text-sm font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider mb-3 pl-2">How are you feeling?</h3>
            <div className="flex flex-wrap gap-2">
                {MOODS.map(m => (
                    <button
                        key={m}
                        onClick={() => setMood(m)}
                        className={`
                            px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border
                            ${mood === m 
                                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 shadow-md transform scale-105' 
                                : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800'}
                        `}
                    >
                        {m}
                    </button>
                ))}
            </div>
        </div>

        {/* Reflection Card */}
        {analysis.reflection && (
            <div className="mt-8 p-6 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 rounded-2xl border border-indigo-100/50 dark:border-indigo-900/50 shadow-sm animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-center gap-2 mb-3">
                    <Sparkles size={18} className="text-indigo-500 dark:text-indigo-400" />
                    <h3 className="text-sm font-semibold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider">Daily Reflection</h3>
                </div>
                <p className="text-stone-700 dark:text-stone-300 serif italic leading-loose">
                    "{analysis.reflection}"
                </p>
                
                <div className="mt-4 flex flex-wrap gap-2">
                    {analysis.tags?.map(tag => (
                        <span key={tag} className="px-3 py-1 bg-white/60 dark:bg-black/20 text-stone-600 dark:text-stone-400 text-xs font-medium rounded-full border border-stone-200 dark:border-stone-800">
                            #{tag}
                        </span>
                    ))}
                </div>
            </div>
        )}

      </div>
    </div>
  );
};