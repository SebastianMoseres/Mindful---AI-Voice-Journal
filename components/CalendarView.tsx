import React, { useMemo, useState } from 'react';
import { JournalEntry } from '../types';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isToday, 
  addMonths, 
  subMonths, 
  getDay,
  parseISO
} from 'date-fns';
import { ChevronLeft, ChevronRight, Star, Search, Image as ImageIcon, X } from 'lucide-react';

interface CalendarViewProps {
  entries: Record<string, JournalEntry>;
  onSelectDate: (date: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ entries, onSelectDate }) => {
  const [currentDate, setCurrentDate] = React.useState(new Date());
  const [searchTerm, setSearchTerm] = useState('');

  // Calendar Logic
  const days = useMemo(() => {
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  const startDayOfWeek = getDay(startOfMonth(currentDate)); 
  const emptyDays = Array(startDayOfWeek).fill(null);

  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  // Search Logic
  const filteredEntries = useMemo(() => {
    if (!searchTerm.trim()) return [];
    return (Object.values(entries) as JournalEntry[])
      .filter(entry => 
        entry.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())) ||
        entry.mood?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [entries, searchTerm]);

  // Helper to safely format date string YYYY-MM-DD
  const formatEntryDate = (dateString: string) => {
    const [y, m, d] = dateString.split('-').map(Number);
    const localDate = new Date(y, m - 1, d);
    return format(localDate, 'MMMM do, yyyy');
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-8 animate-in fade-in duration-500">
      
      {/* Search Bar */}
      <div className="mb-8 relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search size={18} className="text-stone-400" />
        </div>
        <input 
          type="text"
          placeholder="Search entries..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-400 dark:focus:ring-stone-600 shadow-sm transition-all"
        />
        {searchTerm && (
          <button 
            onClick={() => setSearchTerm('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {searchTerm ? (
        // Search Results View
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-stone-600 dark:text-stone-400 mb-4">
            Found {filteredEntries.length} results
          </h3>
          {filteredEntries.length === 0 ? (
            <div className="text-center py-12 text-stone-400 dark:text-stone-500">
              No entries found matching "{searchTerm}"
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredEntries.map(entry => (
                <button
                  key={entry.id}
                  onClick={() => onSelectDate(entry.date)}
                  className="w-full text-left p-6 bg-white dark:bg-stone-900 rounded-2xl shadow-sm hover:shadow-md border border-stone-200 dark:border-stone-800 transition-all group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        {formatEntryDate(entry.date)}
                      </span>
                      {entry.mood && (
                         <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                           {entry.mood}
                         </span>
                      )}
                    </div>
                    {entry.image && <ImageIcon size={16} className="text-stone-400" />}
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 line-clamp-2 serif text-sm">
                    {entry.content}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Calendar Grid View
        <>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-serif font-light text-stone-800 dark:text-stone-100">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
            <div className="flex gap-2">
              <button onClick={prevMonth} className="p-2 rounded-full hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400 transition-colors">
                <ChevronLeft size={24} />
              </button>
              <button onClick={nextMonth} className="p-2 rounded-full hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400 transition-colors">
                <ChevronRight size={24} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3 md:gap-4">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-xs font-semibold text-stone-400 dark:text-stone-600 uppercase tracking-wider mb-2">
                {day}
              </div>
            ))}

            {emptyDays.map((_, i) => (
              <div key={`empty-${i}`} className="h-24 md:h-32" />
            ))}

            {days.map(day => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const entry = entries[dateKey];
              const hasEntry = !!entry;
              const isCurrentDay = isToday(day);

              return (
                <button
                  key={dateKey}
                  onClick={() => onSelectDate(dateKey)}
                  className={`
                    group relative h-24 md:h-32 p-3 rounded-2xl text-left transition-all duration-300 border
                    flex flex-col justify-between overflow-hidden
                    ${hasEntry 
                      ? 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 shadow-sm hover:shadow-md hover:-translate-y-1' 
                      : 'bg-transparent border-transparent hover:bg-stone-100 dark:hover:bg-stone-800/50'}
                    ${isCurrentDay && !hasEntry ? 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/50' : ''}
                  `}
                >
                  <div className="flex justify-between items-start w-full z-10">
                    <span className={`
                      text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full
                      ${isCurrentDay 
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900' 
                        : 'text-stone-500 dark:text-stone-400 group-hover:text-stone-900 dark:group-hover:text-stone-200'}
                    `}>
                      {format(day, 'd')}
                    </span>
                    <div className="flex gap-1">
                        {entry?.image && (
                           <ImageIcon size={12} className="text-stone-400 dark:text-stone-500" />
                        )}
                        {entry?.mood && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-700 hidden md:inline-block">
                            {entry.mood}
                        </span>
                        )}
                    </div>
                  </div>

                  {hasEntry ? (
                    <div className="mt-2 space-y-1 z-10">
                      <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2 serif leading-relaxed">
                        {entry.content}
                      </p>
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-20 pointer-events-none">
                        <span className="text-4xl text-stone-300 dark:text-stone-600">+</span>
                    </div>
                  )}
                  
                  {entry?.reflection && (
                     <div className="absolute bottom-1 right-1 opacity-50">
                        <Star size={12} className="text-amber-400 fill-amber-400" />
                     </div>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};