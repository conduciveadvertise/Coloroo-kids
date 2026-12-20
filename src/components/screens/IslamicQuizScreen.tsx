import React, { useState, useEffect } from 'react';
import { ChevronLeft, Volume2, CheckCircle2, Sparkles, BookOpen, Gamepad2, RotateCcw, Star } from 'lucide-react';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import confetti from 'canvas-confetti';
import { ISLAMIC_QUIZ_ROUNDS, IslamicRound } from '../../data/islamicQuizData';
import { sound } from '../../services/soundEffects';

interface IslamicQuizScreenProps {
  onBack: () => void;
  onAddStars?: (stars: number) => void;
}

export const IslamicQuizScreen: React.FC<IslamicQuizScreenProps> = ({ onBack, onAddStars }) => {
  const [selectedRound, setSelectedRound] = useState<IslamicRound | null>(null);
  const [mode, setMode] = useState<'quiz' | 'learn'>('quiz');
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [roundCompleted, setRoundCompleted] = useState(false);

  const playCelebrationChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.1);
        osc.stop(ctx.currentTime + i * 0.1 + 0.35);
      });
    } catch {}
  };

  const speakText = async (text: string): Promise<void> => {
    const cleanText = text
      .replace(/\(PBUH\)/g, 'Peace Be Upon Him')
      .replace(/\(A\.S\.\)/g, 'Alayhis Salam')
      .replace(/\(R\.A\.\)/g, 'RadiAllahu Anhu');
    try {
      try { await TextToSpeech.stop(); } catch {}
      await new Promise((r) => setTimeout(r, 80));
      await TextToSpeech.speak({
        text: cleanText,
        lang: 'en-US',
        rate: 0.9,
        pitch: 1.05,
        volume: 1.0,
      });
    } catch {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.rate = 0.9;
        utter.pitch = 1.05;
        window.speechSynthesis.speak(utter);
      }
    }
  };

  useEffect(() => {
    if (!selectedRound || roundCompleted) return;
    const currentQ = selectedRound.questions[qIndex];
    if (mode === 'quiz') {
      speakText(currentQ.question);
    } else {
      speakText(`${currentQ.question} ... The answer is ${currentQ.answer}`);
    }
  }, [selectedRound, qIndex, mode, roundCompleted]);

  const handleSelectRound = (round: IslamicRound, chosenMode: 'quiz' | 'learn') => {
    sound.playClick?.();
    setSelectedRound(round);
    setMode(chosenMode);
    setQIndex(0);
    setScore(0);
    setSelectedOption(null);
    setIsCorrect(null);
    setRoundCompleted(false);
  };

  const handleOptionClick = async (option: string) => {
    if (!selectedRound || selectedOption !== null) return;
    const currentQ = selectedRound.questions[qIndex];
    const correct = option === currentQ.answer;

    setSelectedOption(option);
    setIsCorrect(correct);

    if (correct) {
      playCelebrationChime();
      sound.playPop?.();
      confetti({ particleCount: 40, spread: 55, origin: { y: 0.7 } });
      setScore((s) => s + 1);
      await speakText(`MashaAllah! ${currentQ.answer} is correct!`);
    } else {
      sound.playError?.();
      await speakText(`Good try! The correct answer is ${currentQ.answer}`);
    }

    await new Promise((r) => setTimeout(r, 400));

    if (qIndex + 1 < selectedRound.questions.length) {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
      setIsCorrect(null);
    } else {
      setRoundCompleted(true);
      playCelebrationChime();
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      onAddStars?.(5);
      await speakText('MashaAllah! You completed the round and earned 5 stars!');
    }
  };

  const handleNextLearn = () => {
    if (!selectedRound) return;
    sound.playClick?.();
    if (qIndex + 1 < selectedRound.questions.length) {
      setQIndex((i) => i + 1);
    } else {
      setRoundCompleted(true);
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
      onAddStars?.(5);
    }
  };

  return (
    <div className="h-screen overflow-y-auto bg-gradient-to-b from-emerald-50 via-teal-50 to-amber-50 px-3 py-2.5 sm:px-4 sm:py-3 select-none flex flex-col">
      {/* Compact Header */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between mb-2.5 shrink-0">
        <button
          onClick={() => {
            sound.playClick?.();
            if (selectedRound) {
              setSelectedRound(null);
            } else {
              onBack();
            }
          }}
          className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-full shadow-sm border border-emerald-100 font-bold text-emerald-900 text-xs sm:text-sm active:scale-95 transition"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{selectedRound ? 'All Rounds' : 'Back'}</span>
        </button>

        <div className="flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-full shadow-sm border border-emerald-100">
          <span className="text-base sm:text-lg">🕌</span>
          <h1 className="font-extrabold text-emerald-900 text-sm sm:text-base">Islamic Quiz (KG)</h1>
        </div>

        <div className="bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full font-extrabold text-xs flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>30 Qs</span>
        </div>
      </div>

      {/* Round Selection Grid */}
      {!selectedRound && (
        <div className="w-full max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 pb-4">
          {ISLAMIC_QUIZ_ROUNDS.map((round) => (
            <div
              key={round.id}
              className="bg-white rounded-2xl p-3 sm:p-4 shadow-sm border-2 border-emerald-100 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-[10px] sm:text-xs font-extrabold px-2.5 py-0.5 rounded-full ${round.badgeColor}`}>
                    Q{(round.id - 1) * 5 + 1}–{round.id * 5}
                  </span>
                  <span className="text-2xl">{round.icon}</span>
                </div>
                <h2 className="text-sm sm:text-base font-extrabold text-gray-900 leading-tight">{round.title}</h2>
                <p className="text-[11px] text-gray-500 font-medium mt-0.5 mb-2.5">{round.subtitle}</p>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => handleSelectRound(round, 'learn')}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200 active:scale-95 transition"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
                <button
                  onClick={() => handleSelectRound(round, 'quiz')}
                  className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-gradient-to-r ${round.color} text-white font-bold text-xs shadow-sm active:scale-95 transition`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Play</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Question / Learn Screen (Fits Landscape Cleanly) */}
      {selectedRound && !roundCompleted && (
        <div className="w-full max-w-4xl mx-auto my-auto bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md border-2 border-emerald-100">
          <div className="flex items-center justify-between mb-2.5">
            <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${selectedRound.badgeColor}`}>
              {selectedRound.title} • {qIndex + 1}/{selectedRound.questions.length}
            </span>
            <button
              onClick={() => {
                const q = selectedRound.questions[qIndex];
                speakText(mode === 'quiz' ? q.question : `${q.question} ... ${q.answer}`);
              }}
              className="flex items-center gap-1 bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-full font-bold text-xs active:scale-95 transition"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen Again</span>
            </button>
          </div>

          {/* Compact Inline Question Box */}
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl px-4 py-3 sm:py-4 mb-3 flex items-center justify-center gap-3 border border-emerald-100">
            <span className="text-3xl sm:text-4xl shrink-0">{selectedRound.questions[qIndex].emoji}</span>
            <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 text-left sm:text-center leading-snug">
              {selectedRound.questions[qIndex].question}
            </h2>
          </div>

          {/* Mode 1: 3 Side-by-Side Quiz Options */}
          {mode === 'quiz' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {selectedRound.questions[qIndex].options.map((opt) => {
                const isPicked = selectedOption === opt;
                const isRightAnswer = opt === selectedRound.questions[qIndex].answer;
                let btnStyle = 'bg-gray-50 border-gray-200 text-gray-900 hover:bg-emerald-50';

                if (selectedOption !== null) {
                  if (isRightAnswer) {
                    btnStyle = 'bg-emerald-500 border-emerald-600 text-white scale-[1.01]';
                  } else if (isPicked && !isCorrect) {
                    btnStyle = 'bg-rose-500 border-rose-600 text-white';
                  } else {
                    btnStyle = 'bg-gray-50 border-gray-200 text-gray-400';
                  }
                }

                return (
                  <button
                    key={opt}
                    onClick={() => handleOptionClick(opt)}
                    className={`w-full px-3 py-3 sm:py-4 rounded-2xl border-2 font-extrabold text-sm sm:text-base flex items-center justify-center text-center gap-2 transition active:scale-95 ${btnStyle}`}
                  >
                    <span>{opt}</span>
                    {selectedOption !== null && isRightAnswer && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            /* Mode 2: Compact Learn & Listen Flashcard */
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-stretch">
              <div className="sm:col-span-2 bg-amber-50 border-2 border-amber-200 rounded-2xl px-4 py-3 flex flex-col justify-center text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Answer</p>
                <p className="text-lg sm:text-2xl font-extrabold text-emerald-900">
                  {selectedRound.questions[qIndex].answer}
                </p>
              </div>
              <button
                onClick={handleNextLearn}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold text-base shadow-sm active:scale-95 transition"
              >
                {qIndex + 1 < selectedRound.questions.length ? 'Next →' : 'Finish 🌟'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Round Completed Celebration */}
      {selectedRound && roundCompleted && (
        <div className="w-full max-w-md mx-auto my-auto bg-white rounded-3xl p-5 shadow-lg border-2 border-emerald-100 text-center">
          <div className="text-4xl mb-2">🏆</div>
          <h2 className="text-xl font-extrabold text-emerald-900 mb-1">MashaAllah!</h2>
          <p className="text-sm text-gray-600 font-semibold mb-3">
            You completed <span className="text-emerald-700 font-bold">{selectedRound.title}</span>
          </p>
          <div className="flex items-center justify-center gap-2 mb-4">
            {mode === 'quiz' && (
              <div className="bg-emerald-50 rounded-full py-1.5 px-3.5 text-sm font-extrabold text-emerald-900">
                Score: {score}/{selectedRound.questions.length}
              </div>
            )}
            <div className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 px-3.5 py-1.5 rounded-full font-extrabold text-sm">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span>+5 Stars</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => handleSelectRound(selectedRound, mode)}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-gray-100 text-gray-800 font-bold text-sm active:scale-95 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
            <button
              onClick={() => setSelectedRound(null)}
              className="py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold text-sm shadow-sm active:scale-95 transition"
            >
              Next Round
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
