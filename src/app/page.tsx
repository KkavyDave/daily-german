'use client';

import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

// --- TYPES ---
type Word = {
  id: number;
  german: string;
  english: string;
  pronunciation: string;
};

type Level = 'home' | 'beginner' | 'medical';

export default function Home() {
  // --- STATE ---
  const [view, setView] = useState<Level>('home');
  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<Record<number, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingId, setRecordingId] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  // --- REFS ---
  const recognitionRef = useRef<any>(null);

  // --- INITIALIZATION (STREAK LOGIC) ---
  useEffect(() => {
    const today = new Date().toDateString();
    const lastPlayed = localStorage.getItem('lastPlayed');
    let currentStreak = parseInt(localStorage.getItem('streak') || '0');

    if (lastPlayed !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastPlayed === yesterday.toDateString()) {
        currentStreak++; // Continued streak
      } else {
        currentStreak = 1; // Reset or new
      }
      localStorage.setItem('lastPlayed', today);
      localStorage.setItem('streak', currentStreak.toString());
    }
    setStreak(currentStreak);
  }, []);

  // --- GAMEPLAY LOGIC ---
  const startGame = (level: 'beginner' | 'medical') => {
    setWords([]); 
    setCurrentIndex(0);
    setResults({});
    setView(level);

    // Fetch words for specific level
    fetch(`/api/words?level=${level}`)
      .then((res) => res.json())
      .then((data) => setWords(data));
  };

  const currentWord = words[currentIndex];
  const isFinished = currentIndex >= words.length && words.length > 0;

  // --- AUDIO OUTPUT (Browser Native) ---
  const playAudio = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'de-DE';
    window.speechSynthesis.speak(utterance);
  };

  // --- SPEECH RECOGNITION (Hold-to-Talk) ---
  const handleStart = () => {
    if (!currentWord || isProcessing) return;
    
    if (!('webkitSpeechRecognition' in window)) {
      alert('Please use Google Chrome for this feature.');
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'de-DE';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = '';

    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      finalTranscript = event.results[current][0].transcript;
    };

    recognitionRef.current = recognition;
    
    // When stopped, send data to API
    recognitionRef.current.onend = async () => {
        if (finalTranscript) {
            await gradeSpeech(currentWord, finalTranscript);
        }
        setRecordingId(null);
    };

    recognition.start();
    setRecordingId(currentWord.id);
  };

  const handleStop = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  // --- GRADING API ---
  const gradeSpeech = async (word: Word, spokenText: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/grade', {
        method: 'POST',
        body: JSON.stringify({ targetWord: word.german, spokenText }),
      });
      const data = await res.json();
      
      setResults((prev) => ({ ...prev, [word.id]: data.score }));

      // Trigger Confetti if Good
      if (data.score === 'Good') {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: view === 'medical' ? ['#0ea5e9', '#14b8a6'] : ['#22c55e', '#a3e635']
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const nextCard = () => {
    if (currentIndex < words.length) {
      setCurrentIndex((prev) => prev + 1);
    }
  };


  // ===================== VIEWS =====================

  // 1. HOME SCREEN (Level Selection)
  if (view === 'home') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex flex-col items-center justify-center p-6 font-sans">
        
        {/* HERO HEADER */}
        <div className="text-center mb-12">
           <h1 className="text-4xl font-black text-blue-900 mb-2 flex flex-col items-center leading-tight">
             Täglich Deutsch
             <span className="text-lg font-medium text-blue-500 mt-2 tracking-wide font-sans">
               Daily German Learning
             </span>
           </h1>
           
           <p className="text-gray-400 text-sm mt-4">Wähle deinen Weg / Choose your path</p>
           
           <div className="mt-6 inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-blue-100">
             <span className="text-orange-500 text-lg">🔥</span>
             <span className="font-bold text-blue-900">{streak} Day Streak</span>
           </div>
        </div>

        {/* CARDS GRID */}
        <div className="grid gap-6 w-full max-w-md">
          
          {/* BEGINNER CARD */}
          <button 
            onClick={() => startGame('beginner')}
            className="group relative bg-white p-6 rounded-3xl shadow-lg border-2 border-transparent hover:border-green-400 hover:shadow-xl transition-all text-left overflow-hidden flex items-center gap-4"
          >
            <div className="bg-green-100 w-16 h-16 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition">
              🌱
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">Beginner Basics</h2>
              <p className="text-gray-500 text-sm">Everyday words & travel.</p>
              <div className="mt-2 text-xs font-bold text-green-600 bg-green-50 inline-block px-2 py-1 rounded">LEVEL 1</div>
            </div>
          </button>

          {/* MEDICAL CARD */}
          <button 
            onClick={() => startGame('medical')}
            className="group relative bg-white p-6 rounded-3xl shadow-lg border-2 border-transparent hover:border-blue-500 hover:shadow-xl transition-all text-left overflow-hidden flex items-center gap-4"
          >
            <div className="bg-blue-100 w-16 h-16 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition">
              🩺
            </div>
            <div>
              <h2 className="text-xl font-bold text-blue-900">Medical Pro</h2>
              <p className="text-blue-400 text-sm">Hospital & Clinic vocabulary.</p>
              <div className="mt-2 text-xs font-bold text-blue-600 bg-blue-50 inline-block px-2 py-1 rounded">LEVEL 2</div>
            </div>
          </button>

        </div>
      </main>
    );
  }

  // 2. LOADING STATE
  if (words.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white">
        <div className="animate-spin text-4xl mb-4">🇩🇪</div>
        <p className="text-gray-500 font-medium">Preparing your lesson...</p>
      </div>
    );
  }

  // 3. COMPLETION SCREEN
  if (isFinished) {
    return (
      <main className="min-h-screen bg-blue-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-blue-100 max-w-md w-full">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-blue-900 mb-2">Lesson Complete!</h1>
          <p className="text-gray-500 text-sm mb-6">Here is how you performed:</p>
          
          <div className="space-y-3 w-full mb-8">
            {words.map(w => (
              <div key={w.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                <span className="font-medium text-gray-700">{w.german}</span>
                <span className={`text-sm font-bold px-2 py-1 rounded ${
                  results[w.id] === 'Good' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                }`}>
                  {results[w.id] || '-'}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-3">
             <button onClick={() => setView('home')} className="w-full bg-gray-100 text-gray-800 px-6 py-4 rounded-xl font-bold hover:bg-gray-200 transition">
               Back to Menu
             </button>
             
             {view === 'beginner' && (
                <button onClick={() => startGame('medical')} className="w-full bg-blue-600 text-white px-6 py-4 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg flex items-center justify-center gap-2">
                  <span>Start Medical Level</span>
                  <span>🩺</span>
                </button>
             )}
          </div>
        </div>
      </main>
    );
  }

  // 4. MAIN GAME LOOP (The Cards)
  const isMedical = view === 'medical';
  const themeColor = isMedical ? 'blue' : 'green';
  const accentColor = isMedical ? 'teal' : 'green';

  return (
    <main className={`min-h-screen flex flex-col items-center justify-center p-4 font-sans relative overflow-hidden 
      ${isMedical ? 'bg-blue-50' : 'bg-green-50'}`}>
      
      {/* HEADER */}
      <header className="absolute top-0 w-full p-6 flex justify-between items-center z-20">
        <div className="flex items-center gap-3">
           <button onClick={() => setView('home')} className="bg-white/80 backdrop-blur p-2 rounded-full shadow-sm hover:shadow-md text-xl transition">
             🏠
           </button>
           <div className="flex flex-col">
              <h1 className={`text-lg font-bold leading-none ${isMedical ? 'text-blue-900' : 'text-green-900'}`}>
                Täglich Deutsch
              </h1>
              <span className={`text-xs font-medium ${isMedical ? 'text-blue-500' : 'text-green-600'}`}>
                Daily German
              </span>
           </div>
        </div>
        
        {/* Streak (Small) */}
        <div className="hidden md:flex items-center gap-1 bg-white/80 backdrop-blur px-3 py-1 rounded-full shadow-sm border border-white/50">
          <span className="text-orange-500">🔥</span>
          <span className={`font-bold ${isMedical ? 'text-blue-900' : 'text-green-900'}`}>{streak}</span>
        </div>
      </header>

      {/* BACKGROUND GRAPHIC (Medical Only) */}
      {isMedical && (
        <div className="absolute inset-0 z-0 opacity-5 pointer-events-none flex items-center">
          <svg viewBox="0 0 500 150" preserveAspectRatio="none" className="w-full h-32 stroke-blue-900" fill="none" strokeWidth="2">
            <path d="M0,75 L100,75 L110,40 L130,110 L150,75 L200,75 L210,20 L240,130 L260,75 L500,75"></path>
          </svg>
        </div>
      )}

      {/* CARD CONTAINER */}
      <div className="w-full max-w-md bg-white rounded-[2rem] overflow-hidden shadow-2xl border border-white/50 relative h-[75vh] flex flex-col z-10">
        
        {/* PROGRESS BARS */}
        <div className="flex gap-2 p-4 absolute top-0 w-full z-10">
          {words.map((_, idx) => (
            <div key={idx} className="h-2 flex-1 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ${
                   idx <= currentIndex 
                     ? (isMedical ? 'bg-blue-500' : 'bg-green-500') 
                     : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>

        {/* MAIN CONTENT */}
        <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6 text-center mt-12">
          
          {/* Result Badge */}
          <div className={`transition-all duration-500 h-8 ${results[currentWord.id] ? 'opacity-100' : 'opacity-0'}`}>
             <span className={`px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wide
               ${results[currentWord.id] === 'Good' 
                 ? (isMedical ? 'bg-teal-100 text-teal-700' : 'bg-green-100 text-green-700') 
                 : 'bg-orange-100 text-orange-700'}`}>
               {results[currentWord.id]}
             </span>
          </div>

          {/* Words */}
          <div className="space-y-1">
            <h1 className={`text-4xl md:text-5xl font-black tracking-tight ${isMedical ? 'text-blue-900' : 'text-gray-800'}`}>
              {currentWord.german}
            </h1>
            <p className="text-lg text-gray-400 font-medium italic">/{currentWord.pronunciation}/</p>
          </div>

          {/* Translation Box */}
          <div className={`px-6 py-3 rounded-xl border-l-4 w-full text-lg font-semibold
             ${isMedical 
                ? 'bg-blue-50 border-blue-500 text-blue-800' 
                : 'bg-green-50 border-green-500 text-green-800'}`}>
            {currentWord.english}
          </div>
        </div>

        {/* CONTROLS */}
        <div className="p-6 bg-white border-t border-gray-100 flex flex-col gap-4">
          
          <div className="flex items-center justify-center gap-6">
            {/* Play Button */}
            <button onClick={() => playAudio(currentWord.german)} className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center hover:bg-gray-100 text-2xl shadow-sm transition">
              🔊
            </button>

            {/* Mic Button */}
            <button
              onMouseDown={handleStart} 
              onMouseUp={handleStop} 
              onMouseLeave={handleStop}
              onTouchStart={(e) => { e.preventDefault(); handleStart(); }} 
              onTouchEnd={(e) => { e.preventDefault(); handleStop(); }}
              className={`w-20 h-20 rounded-full flex items-center justify-center shadow-md transition-all active:scale-90 border-4
                ${recordingId 
                   ? 'bg-red-500 text-white border-red-100 scale-105 shadow-red-200' 
                   : isMedical 
                     ? 'bg-blue-600 border-blue-100 text-white hover:bg-blue-700' 
                     : 'bg-green-600 border-green-100 text-white hover:bg-green-700'}`}
            >
              <span className="text-3xl">{recordingId ? '🛑' : '🎙️'}</span>
            </button>
          </div>

          {/* Next Button (Locked) */}
          <button
            onClick={nextCard}
            disabled={results[currentWord.id] !== 'Good'}
            className={`w-full py-4 font-bold rounded-xl transition-all flex items-center justify-center gap-2
              ${results[currentWord.id] === 'Good' 
                ? (isMedical ? 'bg-blue-600 text-white shadow-lg' : 'bg-green-600 text-white shadow-lg') 
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
          >
            {results[currentWord.id] === 'Good' ? (
              <>Next Word →</>
            ) : (
              <span className="flex items-center gap-2 text-sm">🔒 Speak to unlock</span>
            )}
          </button>
           
          {/* Failsafe Skip */}
          {results[currentWord.id] && results[currentWord.id] !== 'Good' && (
            <button onClick={nextCard} className="text-xs text-gray-400 underline hover:text-gray-600">
              (Skip this word)
            </button>
          )}
        </div>

      </div>
    </main>
  );
}