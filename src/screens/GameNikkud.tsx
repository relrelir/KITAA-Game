
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NikkudQuestion } from '../types';
import { generateNikkudQuestion } from '../services/geminiService';
import { preloadImage } from '../services/imageService';
import { speak, playSound } from '../services/audioService';

interface GameNikkudProps {
    onComplete: (success: boolean) => void;
}

const QUESTIONS_PER_SESSION = 5;
const API_THROTTLE_MS = 2000;

const GameNikkud: React.FC<GameNikkudProps> = ({ onComplete }) => {
    const [currentQuestion, setCurrentQuestion] = useState<NikkudQuestion | null>(null);
    const [score, setScore] = useState(0);
    const [usedWords, setUsedWords] = useState<string[]>([]);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

    const queue = useRef<NikkudQuestion[]>([]);
    const isFetching = useRef(false);
    const lastApiCall = useRef<number>(0);

    const popQuestion = useCallback(() => {
        const nextQuestion = queue.current.shift();
        setCurrentQuestion(nextQuestion || null);
        setIsCorrect(null);
        if (nextQuestion) {
            speak(nextQuestion.sentence.replace('_', 'מה'));
        }
    }, []);

    const fillBuffer = useCallback(async () => {
        if (isFetching.current || queue.current.length >= 3) {
            return;
        }

        const now = Date.now();
        if (now - lastApiCall.current < API_THROTTLE_MS) {
            return;
        }

        isFetching.current = true;
        lastApiCall.current = now;

        try {
            const newQuestion = await generateNikkudQuestion(usedWords);
            
            // Ensure we don't use the same word again in this session
            setUsedWords(prev => [...prev, newQuestion.correctAnswer]);

            // Preload the image before adding to queue
            const seed = `${newQuestion.imageDescription} ${newQuestion.correctAnswer}`;
            await preloadImage(seed);
            
            queue.current.push(newQuestion);

            if (!currentQuestion) {
                popQuestion();
            }
        } catch (error) {
            console.error("Failed to generate nikkud question:", error);
            // In a real app, handle this error more gracefully
        } finally {
            isFetching.current = false;
        }
    }, [usedWords, currentQuestion, popQuestion]);

    useEffect(() => {
        fillBuffer();
        const interval = setInterval(fillBuffer, API_THROTTLE_MS);
        return () => clearInterval(interval);
    }, [fillBuffer]);

    const handleSelect = (selectedOption: string) => {
        if (!currentQuestion || isCorrect !== null) return;

        const isAnswerCorrect = selectedOption === currentQuestion.correctAnswer;
        setIsCorrect(isAnswerCorrect);

        if (isAnswerCorrect) {
            playSound('correct');
            speak('נכון מאוד!');
            
            const newScore = score + 1;
            if (newScore >= QUESTIONS_PER_SESSION) {
                setTimeout(() => onComplete(true), 2000);
            } else {
                setScore(newScore);
                setTimeout(() => {
                    popQuestion();
                    fillBuffer();
                }, 1500);
            }
        } else {
            playSound('incorrect');
            speak('אוי, נסה שוב');
            setTimeout(() => setIsCorrect(null), 1500);
        }
    };
    
    if (!currentQuestion) {
        return <div className="loading-spinner">טוען...</div>;
    }
    
    const seed = `${currentQuestion.imageDescription} ${currentQuestion.correctAnswer}`;
    const imageUrl = `https://api.unsplash.com/random/800x600?${seed}`;

    return (
        <div className="game-container nikkud-game">
            <div className="progress-bar">
                <div className="progress" style={{ width: `${(score / QUESTIONS_PER_SESSION) * 100}%` }}></div>
            </div>
            
            <h2 className="question-sentence">{currentQuestion.sentence}</h2>
            
            <div className="image-container">
                <img src={imageUrl} alt={currentQuestion.imageDescription} className="game-image"/>
            </div>

            <div className="options-container">
                {currentQuestion.options.map((option, index) => (
                    <button 
                        key={index}
                        className={`option-button ${isCorrect === true && option === currentQuestion.correctAnswer ? 'correct' : ''} ${isCorrect === false && option === currentQuestion.correctAnswer ? 'incorrect-reveal' : ''}`}
                        onClick={() => handleSelect(option)}
                        disabled={isCorrect !== null}
                    >
                        {option}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default GameNikkud;
