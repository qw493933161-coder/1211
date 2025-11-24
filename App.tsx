import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { JLPTLevel, VocabularyWord, Story, ListeningChallenge, GrammarPoint, LISTENING_SCENARIOS } from './types';
import { generateVocabulary, generateStory, generateSpeech, generateListeningChallenge, generateGrammarPoint } from './services/geminiService';
import VocabCard from './components/VocabCard';
import AudioPlayer from './components/AudioPlayer';

const App: React.FC = () => {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'home' | 'vocab' | 'story' | 'listening' | 'grammar' | 'spelling'>('home');
  const [currentLevel, setCurrentLevel] = useState<JLPTLevel>(JLPTLevel.N5);
  
  // Data State
  const [xp, setXp] = useState(0);
  const [vocabList, setVocabList] = useState<VocabularyWord[]>([]);
  const [currentVocabIndex, setCurrentVocabIndex] = useState(0);
  
  const [currentStory, setCurrentStory] = useState<Story | null>(null);
  const [storyAudio, setStoryAudio] = useState<string | undefined>(undefined);

  // Listening Challenge State
  const [listeningData, setListeningData] = useState<ListeningChallenge | null>(null);
  const [listeningAudio, setListeningAudio] = useState<string | undefined>(undefined);
  const [currentScenarioIndex, setCurrentScenarioIndex] = useState(0);
  const [userAnswerIndex, setUserAnswerIndex] = useState<number | null>(null);
  const [showScript, setShowScript] = useState(false);
  
  // Grammar State
  const [grammarPoint, setGrammarPoint] = useState<GrammarPoint | null>(null);

  // Spelling State
  const [spellingInput, setSpellingInput] = useState('');
  const [spellingFeedback, setSpellingFeedback] = useState<'idle' | 'correct' | 'incorrect'>('idle');

  // Loading & Error States
  const [loading, setLoading] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Handlers ---

  const startVocabSession = async () => {
    setLoading(true);
    setError(null);
    setActiveTab('vocab');
    setVocabList([]);
    setCurrentVocabIndex(0);
    try {
      const words = await generateVocabulary(currentLevel);
      setVocabList(words);
    } catch (err) {
      setError("Failed to load vocabulary. Please check your connection or API Key.");
    } finally {
      setLoading(false);
    }
  };

  const startStorySession = async () => {
    setLoading(true);
    setError(null);
    setStoryAudio(undefined);
    setActiveTab('story');
    setCurrentStory(null);
    try {
      const story = await generateStory(currentLevel);
      setCurrentStory(story);
      
      // Auto-generate audio for the story
      setAudioLoading(true);
      try {
        const audioData = await generateSpeech(story.contentJP);
        setStoryAudio(audioData);
      } catch (audioErr) {
        console.error("Audio generation failed", audioErr);
      } finally {
        setAudioLoading(false);
      }

    } catch (err) {
      setError("Failed to generate story.");
    } finally {
      setLoading(false);
    }
  };

  const startListeningSession = async (scenarioIndex: number = 0) => {
    setLoading(true);
    setError(null);
    setListeningAudio(undefined);
    setListeningData(null);
    setActiveTab('listening');
    setCurrentScenarioIndex(scenarioIndex);
    setUserAnswerIndex(null);
    setShowScript(false);

    const scenario = LISTENING_SCENARIOS[scenarioIndex % LISTENING_SCENARIOS.length];

    try {
      const data = await generateListeningChallenge(currentLevel, scenario);
      setListeningData(data);

      setAudioLoading(true);
      try {
        const audioData = await generateSpeech(data.scriptJP);
        setListeningAudio(audioData);
      } catch (audioErr) {
        console.error("Audio generation failed", audioErr);
      } finally {
        setAudioLoading(false);
      }

    } catch (err) {
      setError("Failed to generate listening challenge.");
    } finally {
      setLoading(false);
    }
  };

  const startGrammarSession = async () => {
    setLoading(true);
    setError(null);
    setGrammarPoint(null);
    setActiveTab('grammar');

    try {
        const data = await generateGrammarPoint(currentLevel);
        setGrammarPoint(data);
    } catch (err) {
        setError("Failed to load grammar point.");
    } finally {
        setLoading(false);
    }
  };

  const startSpellingSession = async () => {
    setLoading(true);
    setError(null);
    setVocabList([]);
    setCurrentVocabIndex(0);
    setActiveTab('spelling');
    setSpellingInput('');
    setSpellingFeedback('idle');

    try {
        const words = await generateVocabulary(currentLevel);
        setVocabList(words);
    } catch (err) {
        setError("Failed to load spelling words.");
    } finally {
        setLoading(false);
    }
  };

  const handleListeningAnswer = (index: number) => {
    if (userAnswerIndex !== null) return; // Prevent multiple guesses
    setUserAnswerIndex(index);
    if (index === listeningData?.correctOptionIndex) {
      setXp(prev => prev + 20); // More XP for listening
    }
  };

  const handleVocabResult = (remembered: boolean) => {
    if (remembered) {
      setXp(prev => prev + 10);
    }
    if (currentVocabIndex < vocabList.length - 1) {
      setCurrentVocabIndex(prev => prev + 1);
    } else {
      alert(`Session Complete! You earned XP. Total XP: ${xp + (remembered ? 10 : 0)}`);
      setActiveTab('home');
    }
  };

  const checkSpelling = () => {
      const currentWord = vocabList[currentVocabIndex];
      const input = spellingInput.trim().toLowerCase();
      const targetRomaji = currentWord.romaji.toLowerCase();
      const targetHiragana = currentWord.hiragana;

      if (input === targetRomaji || input === targetHiragana) {
          setSpellingFeedback('correct');
          setXp(prev => prev + 15);
      } else {
          setSpellingFeedback('incorrect');
      }
  };

  const nextSpellingWord = () => {
      setSpellingInput('');
      setSpellingFeedback('idle');
      if (currentVocabIndex < vocabList.length - 1) {
          setCurrentVocabIndex(prev => prev + 1);
      } else {
          alert(`Spelling Challenge Complete!`);
          setActiveTab('home');
      }
  };

  // --- Renders ---

  const renderHome = () => (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 space-y-8 animate-fade-in">
      <div className="text-center">
        <div className="mb-4 inline-block p-4 rounded-full bg-pink-100 shadow-inner">
           <i className="fas fa-torii-gate text-6xl text-pink-500"></i>
        </div>
        <h1 className="text-4xl font-bold text-gray-800 mb-2 font-serif">Sakura Learn</h1>
        <p className="text-gray-600">日语学习助手 • Interactive Japanese Tutor</p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm w-full max-w-md border border-pink-100">
        <label className="block text-sm font-medium text-gray-700 mb-3">Select Difficulty Level</label>
        <div className="grid grid-cols-5 gap-2 mb-6">
          {Object.values(JLPTLevel).map((level) => (
            <button
              key={level}
              onClick={() => setCurrentLevel(level)}
              className={`py-2 rounded-lg font-bold text-sm transition-all ${
                currentLevel === level
                  ? 'bg-pink-500 text-white shadow-md transform scale-105'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
        
        <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-500">Total XP</span>
            <span className="text-lg font-bold text-yellow-500"><i className="fas fa-star mr-1"></i>{xp}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5 mb-6">
             <div className="bg-yellow-400 h-2.5 rounded-full" style={{ width: `${Math.min(xp % 100, 100)}%` }}></div>
        </div>

        <div className="space-y-3">
          <button onClick={startVocabSession} className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-400 text-white rounded-xl shadow font-bold hover:shadow-lg transition-all flex items-center justify-center gap-3">
            <i className="fas fa-layer-group"></i> 背单词 (Vocab)
          </button>
          <button onClick={startStorySession} className="w-full py-3 bg-white text-pink-600 border-2 border-pink-500 rounded-xl shadow-sm font-bold hover:bg-pink-50 transition-all flex items-center justify-center gap-3">
            <i className="fas fa-book-open"></i> 阅读 (Story)
          </button>
          <button onClick={() => startListeningSession(0)} className="w-full py-3 bg-indigo-500 text-white rounded-xl shadow font-bold hover:bg-indigo-600 transition-all flex items-center justify-center gap-3">
            <i className="fas fa-headphones"></i> 听力挑战 (Listening)
          </button>
          <button onClick={startGrammarSession} className="w-full py-3 bg-emerald-500 text-white rounded-xl shadow font-bold hover:bg-emerald-600 transition-all flex items-center justify-center gap-3">
             <i className="fas fa-chalkboard-teacher"></i> 语法教室 (Grammar)
          </button>
          <button onClick={startSpellingSession} className="w-full py-3 bg-orange-400 text-white rounded-xl shadow font-bold hover:bg-orange-500 transition-all flex items-center justify-center gap-3">
             <i className="fas fa-pen-fancy"></i> 拼写练习 (Spelling)
          </button>
        </div>
      </div>
    </div>
  );

  const renderVocab = () => (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="w-full max-w-md flex justify-between items-center mb-6">
        <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-gray-600">
          <i className="fas fa-arrow-left text-xl"></i>
        </button>
        <span className="font-bold text-pink-500">{currentLevel} Vocabulary</span>
        <span className="text-sm bg-pink-100 text-pink-600 px-3 py-1 rounded-full">
          {currentVocabIndex + 1} / {vocabList.length}
        </span>
      </div>

      {loading ? (
        <div className="flex flex-col items-center space-y-4">
           <i className="fas fa-circle-notch fa-spin text-4xl text-pink-400"></i>
           <p className="text-gray-500 animate-pulse">Generating custom flashcards...</p>
        </div>
      ) : vocabList.length > 0 ? (
        <VocabCard
          key={currentVocabIndex}
          wordData={vocabList[currentVocabIndex]}
          onNext={handleVocabResult}
        />
      ) : (
        <div className="text-red-500">{error || "No words found."}</div>
      )}
    </div>
  );

  const renderStory = () => (
    <div className="flex flex-col items-center min-h-screen px-4 py-6 max-w-2xl mx-auto">
      <div className="w-full flex justify-between items-center mb-6 sticky top-0 bg-[#fdf2f8]/90 backdrop-blur-sm py-4 z-10">
        <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-gray-600">
          <i className="fas fa-arrow-left text-xl"></i>
        </button>
        <h2 className="font-bold text-gray-800 text-lg truncate px-2">{currentStory?.title || "Loading..."}</h2>
        <div className="w-8"></div>
      </div>

      {loading ? (
         <div className="flex flex-col items-center space-y-4 mt-20">
           <i className="fas fa-pen-nib fa-spin text-4xl text-pink-400"></i>
           <p className="text-gray-500 animate-pulse">Writing a story for you...</p>
        </div>
      ) : currentStory ? (
        <div className="w-full space-y-6 pb-20 animate-fade-in">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-pink-100 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">Audio Companion</span>
              <span className="text-sm text-gray-600">Listen to native pronunciation</span>
            </div>
            <AudioPlayer base64Audio={storyAudio} isLoading={audioLoading} />
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-md border-l-4 border-pink-500">
             <p className="text-xl leading-loose font-medium text-gray-800 font-jp whitespace-pre-wrap">
               {currentStory.contentJP}
             </p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm">
             <h3 className="text-sm font-bold text-gray-400 uppercase mb-3 flex items-center">
                <i className="fas fa-language mr-2"></i> Chinese Translation
             </h3>
             <p className="text-gray-600 leading-relaxed text-sm">
                {currentStory.contentCN}
             </p>
          </div>

          {/* New Vocabulary Section */}
          <div className="bg-amber-50 p-6 rounded-2xl shadow-sm border border-amber-100">
             <h3 className="text-sm font-bold text-amber-600 uppercase mb-4 flex items-center">
                <i className="fas fa-spell-check mr-2"></i> Key Vocabulary
             </h3>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentStory.vocabulary.map((vocab, index) => (
                    <div key={index} className="bg-white p-3 rounded-lg shadow-sm flex flex-col">
                        <span className="font-bold text-gray-800 text-lg">{vocab.word}</span>
                        <span className="text-xs text-gray-400 mb-1">{vocab.reading}</span>
                        <span className="text-sm text-gray-600">{vocab.meaning}</span>
                    </div>
                ))}
             </div>
          </div>

          {/* Updated Grammar Section */}
          <div className="bg-indigo-50 p-6 rounded-2xl shadow-sm border border-indigo-100">
             <h3 className="text-sm font-bold text-indigo-400 uppercase mb-4 flex items-center">
                <i className="fas fa-lightbulb mr-2"></i> Grammar Analysis
             </h3>
             <div className="space-y-4">
                 {currentStory.grammarPoints.map((gp, index) => (
                     <div key={index} className="pb-3 border-b border-indigo-100 last:border-0 last:pb-0">
                         <span className="block font-bold text-indigo-700 mb-1">{gp.pattern}</span>
                         <p className="text-indigo-900/80 text-sm leading-relaxed">{gp.explanation}</p>
                     </div>
                 ))}
             </div>
          </div>

          <button 
             onClick={startStorySession} 
             className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-xl transition-colors"
          >
             Generate Another Story
          </button>
        </div>
      ) : (
        <div className="text-red-500">{error}</div>
      )}
    </div>
  );

  const renderListening = () => (
    <div className="flex flex-col items-center min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="w-full flex justify-between items-center mb-6">
        <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-gray-600">
          <i className="fas fa-arrow-left text-xl"></i>
        </button>
        <span className="font-bold text-indigo-600">Challenge {currentScenarioIndex + 1} / {LISTENING_SCENARIOS.length}</span>
        <span className="text-sm bg-indigo-100 text-indigo-600 px-3 py-1 rounded-full">
          XP: {xp}
        </span>
      </div>

      {loading ? (
        <div className="flex flex-col items-center space-y-4 mt-20">
           <i className="fas fa-headphones-simple fa-spin text-4xl text-indigo-400"></i>
           <p className="text-gray-500 animate-pulse">Generating Audio Scenario...</p>
        </div>
      ) : listeningData ? (
        <div className="w-full space-y-6 animate-fade-in pb-20">
           {/* Scenario Badge */}
           <div className="text-center">
             <span className="inline-block px-4 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-semibold">
               Topic: {listeningData.scenario}
             </span>
           </div>

           {/* Big Audio Player */}
           <div className="bg-white p-8 rounded-3xl shadow-lg border-2 border-indigo-100 flex flex-col items-center justify-center space-y-4">
             <div className="relative">
               <div className="absolute inset-0 bg-indigo-200 rounded-full blur opacity-20 animate-pulse"></div>
               <AudioPlayer base64Audio={listeningAudio} isLoading={audioLoading} />
             </div>
             <p className="text-gray-500 text-sm font-medium">Listen carefully and answer the question</p>
           </div>

           {/* Question */}
           <div className="bg-white p-6 rounded-2xl shadow-sm">
             <h3 className="text-lg font-bold text-gray-800 mb-4">
               {listeningData.questionCN}
             </h3>
             
             <div className="space-y-3">
               {listeningData.options.map((option, idx) => {
                 let btnClass = "bg-gray-50 border-gray-200 hover:bg-gray-100";
                 let icon = <div className="w-6 h-6 rounded-full border-2 border-gray-300 mr-3"></div>;

                 if (userAnswerIndex !== null) {
                   if (idx === listeningData.correctOptionIndex) {
                     btnClass = "bg-green-100 border-green-400 text-green-800";
                     icon = <i className="fas fa-check-circle text-green-500 text-xl mr-3"></i>;
                   } else if (idx === userAnswerIndex) {
                     btnClass = "bg-red-100 border-red-400 text-red-800";
                     icon = <i className="fas fa-times-circle text-red-500 text-xl mr-3"></i>;
                   } else {
                     btnClass = "bg-gray-50 border-gray-100 text-gray-400 opacity-50";
                   }
                 }

                 return (
                    <button
                      key={idx}
                      disabled={userAnswerIndex !== null}
                      onClick={() => handleListeningAnswer(idx)}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all flex items-center ${btnClass}`}
                    >
                      {icon}
                      <span className="font-medium">{option}</span>
                    </button>
                 );
               })}
             </div>
           </div>

           {/* Feedback & Script (Shown after answer) */}
           {userAnswerIndex !== null && (
             <div className="space-y-4 animate-fade-in">
               <div className={`p-4 rounded-xl border ${userAnswerIndex === listeningData.correctOptionIndex ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                 <div className="font-bold mb-1 flex items-center">
                    <i className={`fas ${userAnswerIndex === listeningData.correctOptionIndex ? 'fa-check' : 'fa-info-circle'} mr-2`}></i>
                    Explanation
                 </div>
                 <p className="text-sm text-gray-700">{listeningData.explanation}</p>
               </div>

               <button 
                 onClick={() => setShowScript(!showScript)}
                 className="w-full text-indigo-600 text-sm font-medium hover:underline"
               >
                 {showScript ? "Hide Transcript" : "Show Transcript"}
               </button>
               
               {showScript && (
                 <div className="bg-indigo-900 text-white p-4 rounded-xl text-sm leading-relaxed font-jp">
                   {listeningData.scriptJP}
                 </div>
               )}

               <button
                  onClick={() => startListeningSession(currentScenarioIndex + 1)}
                  className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 transition-all transform active:scale-95"
               >
                  Next Challenge <i className="fas fa-arrow-right ml-2"></i>
               </button>
             </div>
           )}
        </div>
      ) : (
        <div className="text-red-500">{error}</div>
      )}
    </div>
  );

  const renderGrammar = () => (
    <div className="flex flex-col items-center min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="w-full flex justify-between items-center mb-6">
        <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-gray-600">
          <i className="fas fa-arrow-left text-xl"></i>
        </button>
        <span className="font-bold text-emerald-600">Grammar Lesson</span>
      </div>

      {loading ? (
        <div className="flex flex-col items-center space-y-4 mt-20">
           <i className="fas fa-chalkboard fa-spin text-4xl text-emerald-400"></i>
           <p className="text-gray-500 animate-pulse">Preparing lesson...</p>
        </div>
      ) : grammarPoint ? (
         <div className="w-full space-y-6 animate-fade-in pb-20">
             <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-emerald-100">
                 <div className="bg-emerald-500 p-8 text-center">
                     <h2 className="text-3xl font-bold text-white mb-2">{grammarPoint.pattern}</h2>
                     <p className="text-emerald-100 font-medium">{grammarPoint.meaning}</p>
                 </div>
                 <div className="p-8 space-y-6">
                     <div>
                         <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Explanation</h3>
                         <p className="text-gray-700 leading-relaxed">{grammarPoint.explanation}</p>
                     </div>
                     <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                         <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wide mb-3">Example</h3>
                         <p className="text-lg font-medium text-gray-800 mb-2">{grammarPoint.exampleJP}</p>
                         <p className="text-sm text-gray-500">{grammarPoint.exampleCN}</p>
                     </div>
                 </div>
             </div>

             <button
               onClick={startGrammarSession}
               className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl shadow-lg hover:bg-emerald-700 transition-all active:scale-95"
             >
               Next Grammar Point <i className="fas fa-arrow-right ml-2"></i>
             </button>
         </div>
      ) : (
          <div className="text-red-500">{error}</div>
      )}
    </div>
  );

  const renderSpelling = () => {
      const currentWord = vocabList[currentVocabIndex];

      return (
        <div className="flex flex-col items-center min-h-screen px-4 py-6 max-w-md mx-auto">
            <div className="w-full flex justify-between items-center mb-6">
                <button onClick={() => setActiveTab('home')} className="text-gray-400 hover:text-gray-600">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <span className="font-bold text-orange-500">Spelling Quiz</span>
                <span className="text-sm bg-orange-100 text-orange-600 px-3 py-1 rounded-full">
                    {currentVocabIndex + 1} / {vocabList.length}
                </span>
            </div>

            {loading ? (
                <div className="flex flex-col items-center space-y-4 mt-20">
                    <i className="fas fa-pen-fancy fa-spin text-4xl text-orange-400"></i>
                    <p className="text-gray-500 animate-pulse">Preparing quiz...</p>
                </div>
            ) : currentWord ? (
                <div className="w-full space-y-8 animate-fade-in pb-20">
                    <div className="bg-white p-8 rounded-3xl shadow-lg border-2 border-orange-100 text-center">
                        <span className="text-gray-400 text-sm uppercase tracking-widest font-bold">Translate to Japanese</span>
                        <h2 className="text-4xl font-bold text-gray-800 mt-4 mb-8">{currentWord.meaning}</h2>
                        
                        {spellingFeedback === 'idle' ? (
                             <div className="space-y-4">
                                <input
                                    type="text"
                                    value={spellingInput}
                                    onChange={(e) => setSpellingInput(e.target.value)}
                                    placeholder="Type Romaji or Hiragana..."
                                    className="w-full p-4 text-center text-xl border-2 border-gray-200 rounded-xl focus:border-orange-400 focus:outline-none transition-colors"
                                    onKeyDown={(e) => e.key === 'Enter' && checkSpelling()}
                                />
                                <button
                                    onClick={checkSpelling}
                                    disabled={!spellingInput}
                                    className="w-full py-3 bg-orange-500 text-white font-bold rounded-xl shadow hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
                                >
                                    Check Answer
                                </button>
                             </div>
                        ) : (
                             <div className="animate-fade-in">
                                 <div className={`mb-6 p-4 rounded-xl ${spellingFeedback === 'correct' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                     <div className="text-2xl font-bold mb-1">
                                         {spellingFeedback === 'correct' ? 'Correct!' : 'Incorrect'}
                                     </div>
                                     <div className="text-4xl font-bold my-2">{currentWord.word}</div>
                                     <div className="text-xl">{currentWord.hiragana}</div>
                                     <div className="text-sm opacity-70">({currentWord.romaji})</div>
                                 </div>
                                 <button
                                     onClick={nextSpellingWord}
                                     className="w-full py-3 bg-gray-800 text-white font-bold rounded-xl shadow hover:bg-gray-900 transition-all"
                                 >
                                     Next Word <i className="fas fa-arrow-right ml-2"></i>
                                 </button>
                             </div>
                        )}
                    </div>
                    <div className="text-center text-gray-400 text-sm">
                        Hint: You can type "neko" or "ねこ"
                    </div>
                </div>
            ) : (
                <div className="text-red-500">{error}</div>
            )}
        </div>
      );
  };

  return (
    <div className="min-h-screen font-sans bg-[#fdf2f8]">
       {/* Background decorations */}
       <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0 opacity-40">
           <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
           <div className="absolute top-[-10%] right-[-10%] w-64 h-64 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
           <div className="absolute bottom-[-10%] left-[20%] w-64 h-64 bg-yellow-100 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
       </div>

       {/* Content */}
       <div className="relative z-10">
        {activeTab === 'home' && renderHome()}
        {activeTab === 'vocab' && renderVocab()}
        {activeTab === 'story' && renderStory()}
        {activeTab === 'listening' && renderListening()}
        {activeTab === 'grammar' && renderGrammar()}
        {activeTab === 'spelling' && renderSpelling()}
       </div>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);