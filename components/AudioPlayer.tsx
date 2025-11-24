import React, { useState, useEffect, useRef } from 'react';
import { decodeBase64, decodeAudioData } from '../services/audioUtils';

interface AudioPlayerProps {
  base64Audio: string | undefined;
  isLoading: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ base64Audio, isLoading }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (sourceRef.current) {
        sourceRef.current.stop();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const playAudio = async () => {
    if (!base64Audio) return;

    try {
      setIsPlaying(true);
      
      // Initialize Audio Context if not exists or closed
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
         audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
             sampleRate: 24000 
         });
      }

      // Decode
      const byteArray = decodeBase64(base64Audio);
      const audioBuffer = await decodeAudioData(byteArray, audioContextRef.current, 24000);

      // Create Source
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      
      source.onended = () => {
        setIsPlaying(false);
      };

      sourceRef.current = source;
      source.start();

    } catch (error) {
      console.error("Audio playback error:", error);
      setIsPlaying(false);
    }
  };

  const stopAudio = () => {
    if (sourceRef.current) {
      sourceRef.current.stop();
      setIsPlaying(false);
    }
  };

  if (isLoading) {
    return (
      <button disabled className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center animate-pulse">
        <i className="fas fa-spinner fa-spin text-gray-400"></i>
      </button>
    );
  }

  if (!base64Audio) {
      return (
          <button disabled className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-300">
             <i className="fas fa-volume-mute"></i>
          </button>
      )
  }

  return (
    <button
      onClick={isPlaying ? stopAudio : playAudio}
      className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all transform hover:scale-105 ${
        isPlaying ? 'bg-pink-500 text-white animate-pulse' : 'bg-white text-pink-500 border-2 border-pink-100'
      }`}
    >
      <i className={`fas ${isPlaying ? 'fa-stop' : 'fa-volume-up'}`}></i>
    </button>
  );
};

export default AudioPlayer;
