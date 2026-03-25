import { useState, useCallback, useEffect } from 'react';
import type { HabitNote } from '@/lib/types';
import { habitRepository } from '@/src/data/habitRepository';

export function useNotes() {
  const [notes, setNotes] = useState<HabitNote[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initial load from repository
  useEffect(() => {
    if (!isInitialized) {
      try {
        const savedNotes = habitRepository.getNotes();
        if (savedNotes && savedNotes.length > 0) {
          setNotes(savedNotes);
        }
      } catch (err) {
        console.error('[useNotes] Failed to load initial notes:', err);
      } finally {
        setIsInitialized(true);
      }
    }
  }, [isInitialized]);

  // Save to repository whenever notes change
  useEffect(() => {
    if (isInitialized) {
      try {
        habitRepository.saveNotes(notes);
      } catch (err) {
        console.error('[useNotes] Failed to save notes:', err);
      }
    }
  }, [notes, isInitialized]);

  const addNote = useCallback((noteData: Omit<HabitNote, 'id' | 'createdAt'>) => {
    const newNote: HabitNote = {
      ...noteData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setNotes(prev => [newNote, ...prev]);
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes(prev => prev.filter(note => note.id !== id));
  }, []);

  return {
    notes,
    addNote,
    deleteNote,
    setNotes
  };
}
