import React, { useState, useEffect } from 'react';
import { CalendarView } from './components/CalendarView';
import { JournalEntryView } from './components/JournalEntryView';
import { useJournal } from './hooks/useJournal';
import { AppView } from './types';
import { BookOpen, Moon, Sun } from 'lucide-react';

const App: React.FC = () => {
  const { entries, saveEntry, getEntry, deleteEntry } = useJournal();
  const [view, setView] = useState<AppView>(AppView.CALENDAR);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
             (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(!darkMode);

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setView(AppView.ENTRY);
  };

  const handleBack = () => {
    setSelectedDate(null);
    setView(AppView.CALENDAR);
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 transition-colors duration-300">
      {view === AppView.CALENDAR && (
        <>
            <header className="pt-12 pb-4 px-8 max-w-4xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-stone-900 dark:bg-stone-100 text-stone-50 dark:text-stone-900 rounded-2xl transition-colors">
                        <BookOpen size={24} />
                    </div>
                    <h1 className="text-3xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-100">Mindful</h1>
                </div>
                <button 
                  onClick={toggleTheme}
                  className="p-2 rounded-full hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400 transition-colors"
                >
                  {darkMode ? <Sun size={24} /> : <Moon size={24} />}
                </button>
            </header>
            <main>
            <CalendarView 
                entries={entries} 
                onSelectDate={handleSelectDate} 
            />
            </main>
             <footer className="text-center py-8 text-stone-400 dark:text-stone-600 text-sm">
                <p>Dictate your day. Refine with AI.</p>
            </footer>
        </>
      )}

      {view === AppView.ENTRY && selectedDate && (
        <JournalEntryView 
          date={selectedDate}
          initialEntry={getEntry(selectedDate)}
          onSave={(entry) => {
              saveEntry(entry);
          }}
          onDelete={deleteEntry}
          onBack={handleBack}
        />
      )}
    </div>
  );
};

export default App;