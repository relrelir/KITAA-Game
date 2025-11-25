import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LetterQuestion } from '../types';
import { generateLetterQuestion } from '../services/geminiService';
import { preloadImage } from '../services/imageService';
import { speakHebrew, playSound } from '../services/audioService';

interface GameLettersProps {
    onComplete: (success: boolean) => void;
}

const QUESTIONS_PER_SESSION = 5;
const API_THROTTLE_MS = 2000;
const BUFFER_SIZE = 3;

interface QueuedLetterQuestion {
    question: LetterQuestion;
    imageUrl: string;
}

const GameLetters: React.FC<GameLettersProps> = ({ onComplete }) => {
    const [currentQuestion, setCurrentQuestion] = useState<QueuedLetterQuestion | null>(null);
    const [score, setScore] = useState(0);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
    
    const queue = useRef<QueuedLetterQuestion[]>([]);
    const usedWords = useRef<string[]>([]);
    const isFetching = useRef(false);
    const lastApiCall = useRef<number>(0);

    const popQuestion = useCallback(() => {
        const nextQuestion = queue.current.shift();
        setCurrentQuestion(nextQuestion || null);
        setIsCorrect(null);
        if (nextQuestion) {
            speakHebrew(`מצא את האות ${nextQuestion.question.correctAnswer}`);
        }
    }, []);

    const fillBuffer = useCallback(async () => {
        if (isFetching.current || queue.current.length >= BUFFER_SIZE) {
            return;
        }

        const now = Date.now();
        if (now - lastApiCall.current < API_THROTTLE_MS) {
            // Respect the throttle delay
            return;
        }

        isFetching.current = true;
        lastApiCall.current = now;

        try {
            const question = await generateLetterQuestion(usedWords.current);
            usedWords.current.push(question.correctAnswer);

            const seed = `${question.imageDescription} ${question.correctAnswer}`;
            const imageUrl = `https://api.unsplash.com/random/800x600?${seed}`;
            
            // **Strict Preloading:** Only add to queue after image is loaded
            await preloadImage(imageUrl);
            
            queue.current.push({ question, imageUrl });

            // If the game hasn't started yet, pop the first question
            if (!currentQuestion) {
                popQuestion();
            }
        } catch (error) {
            console.error("Failed to generate letter question:", error);
            // Optional: Implement a retry mechanism or user feedback
        } finally {
            isFetching.current = false;
        }
    }, [currentQuestion, popQuestion]);

    useEffect(() => {
        // Initial fill and set up interval to keep buffer full
        fillBuffer();
        const interval = setInterval(fillBuffer, API_THROTTLE_MS + 100); // Check slightly more often than throttle
        return () => clearInterval(interval);
    }, [fillBuffer]);

    const handleSelect = (selectedOption: string) => {
        if (!currentQuestion || isCorrect !== null) return;

        const isAnswerCorrect = selectedOption === currentQuestion.question.correctAnswer;
        setIsCorrect(isAnswerCorrect);

        if (isAnswerCorrect) {
            playSound('correct');
            speakHebrew('נכון מאוד!');
            
            const newScore = score + 1;
            // **Immediate Win Check**
            if (newScore >= QUESTIONS_PER_SESSION) {
                setTimeout(() => onComplete(true), 1500); // Allow sound to play
            } else {
                setScore(newScore);
                // **Zero Latency Transition**
                setTimeout(() => {
                    popQuestion();
                    fillBuffer(); // Trigger buffer fill immediately after popping
                }, 1500);
            }
        } else {
            playSound('incorrect');
            speakHebrew('אוי, נסה שוב');
            setTimeout(() => setIsCorrect(null), 1500); // Reset for another try
        }
    };
    
    if (!currentQuestion) {
        return <div className="loading-spinner">טוען משחק...</div>;
    }

    const { question, imageUrl } = currentQuestion;

    return (
        <div className="game-container letters-game">
            <div className="progress-bar">
                <div className="progress" style={{ width: `${(score / QUESTIONS_PER_SESSION) * 100}%` }}></div>
            </div>
            
            <h2 className="question-title">מצא את האות: {question.correctAnswer}</h2>
            
            <div className="image-container">
                <img src={imageUrl} alt={question.imageDescription} className="game-image"/>
            </div>

            <div className="options-container">
                {question.options.map((option) => (
                    <button 
                        key={option}
                        className={`option-button ${isCorrect === true && option === question.correctAnswer ? 'correct' : ''} ${isCorrect === false && option === question.correctAnswer ? 'incorrect-reveal' : ''}`}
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

export default GameLetters;