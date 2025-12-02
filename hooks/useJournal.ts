import { useState, useEffect, useCallback } from 'react';
import { JournalEntry } from '../types';

const STORAGE_KEY = 'mindful_journal_entries';

export const useJournal = () => {
  const [entries, setEntries] = useState<Record<string, JournalEntry>>({});

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setEntries(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load journal entries", e);
    }
  }, []);

  const saveEntry = useCallback((entry: JournalEntry) => {
    setEntries((prev) => {
      const newEntries = { ...prev, [entry.date]: entry };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newEntries));
      return newEntries;
    });
  }, []);

  const getEntry = useCallback((date: string) => {
    return entries[date];
  }, [entries]);

  const deleteEntry = useCallback((date: string) => {
    setEntries((prev) => {
      const newEntries = { ...prev };
      delete newEntries[date];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newEntries));
      return newEntries;
    });
  }, []);

  return { entries, saveEntry, getEntry, deleteEntry };
};