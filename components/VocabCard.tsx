import React, { useState } from 'react';
import { VocabularyWord } from '../types';

interface VocabCardProps {
  wordData: VocabularyWord;
  onNext: (remembered: boolean) => void;
}

const VocabCard: React.FC<VocabCardProps> = ({ wordData, onNext }) => {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  return (
    <div className="w-full max-w-md h-96 relative perspective-1000 cursor-pointer group" onClick={handleFlip}>
      <div
        className={`w-full h-full relative transform-style-3d transition-all duration-500 shadow-xl rounded-2xl ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* Front Side */}
        <div className="absolute w-full h-full backface-hidden bg-white rounded-2xl p-8 flex flex-col items-center justify-center border-2 border-pink-100">
          <span className="text-sm text-pink-500 font-semibold mb-2 tracking-widest uppercase">Tap to Flip</span>
          <h2 className="text-6xl font-bold text-gray-800 mb-2 text-center">{wordData.word}</h2>
          <p className="text-2xl text-gray-500 font-light">{wordData.hiragana}</p>
        </div>

        {/* Back Side */}
        <div className="absolute w-full h-full backface-hidden rotate-y-180 bg-pink-50 rounded-2xl p-6 flex flex-col justify-between border-2 border-pink-200 overflow-y-auto">
          <div className="text-center mt-4">
             <h3 className="text-3xl font-bold text-gray-800 mb-1">{wordData.word}</h3>
             <p className="text-gray-500 mb-4 text-sm">[{wordData.romaji}]</p>
             <div className="bg-white px-4 py-2 rounded-lg shadow-sm inline-block">
                <p className="text-xl text-pink-600 font-medium">{wordData.meaning}</p>
             </div>
          </div>

          <div className="mt-6 bg-white/60 p-4 rounded-lg">
            <p className="text-lg text-gray-800 font-medium mb-1">{wordData.exampleJP}</p>
            <p className="text-sm text-gray-500">{wordData.exampleCN}</p>
          </div>

          <div className="flex gap-4 mt-6" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => onNext(false)}
              className="flex-1 py-3 bg-red-100 text-red-600 rounded-xl font-bold hover:bg-red-200 transition-colors"
            >
              <i className="fas fa-times mr-2"></i> 忘记
            </button>
            <button
              onClick={() => onNext(true)}
              className="flex-1 py-3 bg-green-100 text-green-600 rounded-xl font-bold hover:bg-green-200 transition-colors"
            >
              <i className="fas fa-check mr-2"></i> 记得
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VocabCard;
