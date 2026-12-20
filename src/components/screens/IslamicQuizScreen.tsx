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

  const speakText = async (text: string) => {
    const cleanText = text.replace(/\(PBUH\)/g, 'Peace Be Upon Him').replace(/\(A\.S\.\)/g, 'Alayhis Salam').replace(/\(R\.A\.\)/g, 'RadiAllahu Anhu');
    try {
      await TextToSpeech.stop();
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

  const handleOptionClick = (option: string) => {
    if (!selectedRound || selectedOption !== null) return;
    const currentQ = selectedRound.questions[qIndex];
    const correct = option === currentQ.answer;

    setSelectedOption(option);
    setIsCorrect(correct);

    if (correct) {
      sound.playSuccess?.();
      setScore((s) => s + 1);
      speakText(`MashaAllah! ${currentQ.answer} is correct!`);
    } else {
      sound.playError?.();
      speakText(`Good try! The correct answer is ${currentQ.answer}`);
    }

    setTimeout(() => {
      if (qIndex + 1 < selectedRound.questions.length) {
        setQIndex((i) => i + 1);
        setSelectedOption(null);
        setIsCorrect(null);
      } else {
        setRoundCompleted(true);
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
        onAddStars?.(5);
        speakText('MashaAllah! You completed the round and earned 5 stars!');
      }
    }, 2200);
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
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-teal-50 to-amber-50 p-4 pb-10 select-none">
      {/* Header */}
      <div className="max-w-4xl mx-auto flex items-center justify-between mb-5">
        <button
          onClick={() => {
            sound.playClick?.();
            if (selectedRound) {
              setSelectedRound(null);
            } else {
              onBack();
            }
          }}
          className="flex items-center gap-1.5 bg-white px-4 py-2 rounded-full shadow-sm border border-emerald-100 font-bold text-emerald-900 active:scale-95 transition"
        >
          <ChevronLeft className="w-5 h-5" />
          <span>{selectedRound ? 'All Rounds' : 'Back'}</span>
        </button>

        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-emerald-100">
          <span className="text-xl">🕌</span>
          <h1 className="font-extrabold text-emerald-900 text-base sm:text-lg">Islamic Quiz (KG)</h1>
        </div>

        <div className="bg-amber-100 text-amber-900 px-3 py-1.5 rounded-full font-extrabold text-xs sm:text-sm flex items-center gap-1">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>30 Qs</span>
        </div>
      </div>

      {/* Round Selection Grid */}
      {!selectedRound && (
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ISLAMIC_QUIZ_ROUNDS.map((round) => (
            <div
              key={round.id}
              className="bg-white rounded-3xl p-5 shadow-md border-2 border-emerald-100 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${round.badgeColor}`}>
                    Questions {(round.id - 1) * 5 + 1}–{round.id * 5}
                  </span>
                  <span className="text-3xl">{round.icon}</span>
                </div>
                <h2 className="text-lg font-extrabold text-gray-900">{round.title}</h2>
                <p className="text-xs text-gray-500 font-medium mt-0.5 mb-4">{round.subtitle}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSelectRound(round, 'learn')}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200 active:scale-95 transition"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Listen</span>
                </button>
                <button
                  onClick={() => handleSelectRound(round, 'quiz')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-gradient-to-r ${round.color} text-white font-bold text-xs shadow-sm active:scale-95 transition`}
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Play Quiz</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Question / Learn Screen */}
      {selectedRound && !roundCompleted && (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 shadow-lg border-2 border-emerald-100">
          <div className="flex items-center justify-between mb-4">
            <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${selectedRound.badgeColor}`}>
              {selectedRound.title} • {qIndex + 1}/{selectedRound.questions.length}
            </span>
            <button
              onClick={() => {
                const q = selectedRound.questions[qIndex];
                speakText(mode === 'quiz' ? q.question : `${q.question} ... ${q.answer}`);
              }}
              className="flex items-center gap-1.5 bg-emerald-100 text-emerald-900 px-3.5 py-2 rounded-full font-bold text-xs active:scale-95 transition"
            >
              <Volume2 className="w-4 h-4" />
              <span>Listen Again</span>
            </button>
          </div>

          {/* Question Box */}
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl p-5 mb-5 text-center border border-emerald-100">
            <div className="text-4xl mb-2">{selectedRound.questions[qIndex].emoji}</div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">
              {selectedRound.questions[qIndex].question}
            </h2>
          </div>

          {/* Mode 1: Quiz Options */}
          {mode === 'quiz' ? (
            <div className="space-y-3">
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
                    className={`w-full p-4 rounded-2xl border-2 font-extrabold text-base sm:text-lg flex items-center justify-between transition ${btnStyle}`}
                  >
                    <span>{opt}</span>
                    {selectedOption !== null && isRightAnswer && <CheckCircle2 className="w-6 h-6" />}
                  </button>
                );
              })}
            </div>
          ) : (
            /* Mode 2: Learn & Listen Flashcard */
            <div className="text-center space-y-4">
              <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">Answer</p>
                <p className="text-2xl font-extrabold text-emerald-900">
                  {selectedRound.questions[qIndex].answer}
                </p>
              </div>
              <button
                onClick={handleNextLearn}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold text-lg shadow-md active:scale-95 transition"
              >
                {qIndex + 1 < selectedRound.questions.length ? 'Next Question →' : 'Finish Round 🌟'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Round Completed Celebration */}
      {selectedRound && roundCompleted && (
        <div className="max-w-md mx-auto bg-white rounded-3xl p-7 shadow-lg border-2 border-emerald-100 text-center">
          <div className="text-5xl mb-3">🏆</div>
          <h2 className="text-2xl font-extrabold text-emerald-900 mb-1">MashaAllah!</h2>
          <p className="text-gray-600 font-semibold mb-4">
            You completed <span className="text-emerald-700 font-bold">{selectedRound.title}</span>
          </p>
          {mode === 'quiz' && (
            <div className="bg-emerald-50 rounded-2xl py-3 px-4 mb-4 font-extrabold text-emerald-900">
              Score: {score} / {selectedRound.questions.length}
            </div>
          )}
          <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 px-4 py-2 rounded-full font-extrabold text-sm mb-6">
            <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
            <span>+5 Stars Earned!</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleSelectRound(selectedRound, mode)}
              className="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-gray-100 text-gray-800 font-bold active:scale-95 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
            <button
              onClick={() => setSelectedRound(null)}
              className="py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold shadow-sm active:scale-95 transition"
            >
              Next Round
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
