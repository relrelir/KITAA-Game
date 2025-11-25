import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NikkudQuestion } from '../types';
import { generateNikkudQuestion } from '../services/geminiService';
import { preloadImage } from '../services/imageService';
import { speakHebrew, playSound } from '../services/audioService';

interface GameNikkudProps {
    onComplete: (success: boolean) => void;
}

const QUESTIONS_PER_SESSION = 5;
const API_THROTTLE_MS = 2000;
const BUFFER_SIZE = 3;

interface QueuedNikkudQuestion {
    question: NikkudQuestion;
    imageUrl: string;
}

const GameNikkud: React.FC<GameNikkudProps> = ({ onComplete }) => {
    const [currentQuestion, setCurrentQuestion] = useState<QueuedNikkudQuestion | null>(null);
    const [score, setScore] = useState(0);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

    const queue = useRef<QueuedNikkudQuestion[]>([]);
    const usedWords = useRef<string[]>([]);
    const isFetching = useRef(false);
    const lastApiCall = useRef<number>(0);

    const popQuestion = useCallback(() => {
        const nextQuestion = queue.current.shift();
        setCurrentQuestion(nextQuestion || null);
        setIsCorrect(null);
        if (nextQuestion) {
            speakHebrew(nextQuestion.question.sentence.replace('_', 'איך אומרים'));
        }
    }, []);

    const fillBuffer = useCallback(async () => {
        if (isFetching.current || queue.current.length >= BUFFER_SIZE) {
            return;
        }

        const now = Date.now();
        if (now - lastApiCall.current < API_THROTTLE_MS) {
            return;
        }

        isFetching.current = true;
        lastApiCall.current = now;

        try {
            const question = await generateNikkudQuestion(usedWords.current);
            usedWords.current.push(question.correctAnswer);

            const seed = `${question.imageDescription} ${question.correctAnswer}`;
            const imageUrl = `https://api.unsplash.com/random/800x600?${seed}`;
            
            await preloadImage(imageUrl);
            
            queue.current.push({ question, imageUrl });

            if (!currentQuestion) {
                popQuestion();
            }
        } catch (error) {
            console.error("Failed to generate nikkud question:", error);
        } finally {
            isFetching.current = false;
        }
    }, [currentQuestion, popQuestion]);

    useEffect(() => {
        fillBuffer();
        const interval = setInterval(fillBuffer, API_THROTTLE_MS + 100);
        return () => clearInterval(interval);
    }, [fillBuffer]);

    const handleSelect = (selectedOption: string) => {
        if (!currentQuestion || isCorrect !== null) return;

        const isAnswerCorrect = selectedOption === currentQuestion.question.correctAnswer;
        setIsCorrect(isAnswerCorrect);

        if (isAnswerCorrect) {
            playSound('correct');
            speakHebrew('מעולה!');
            
            const newScore = score + 1;
            if (newScore >= QUESTIONS_PER_SESSION) {
                setTimeout(() => onComplete(true), 1500);
            } else {
                setScore(newScore);
                setTimeout(() => {
                    popQuestion();
                    fillBuffer();
                }, 1500);
            }
        } else {
            playSound('incorrect');
            speakHebrew('טעות, נסה שוב');
            setTimeout(() => setIsCorrect(null), 1500);
        }
    };
    
    if (!currentQuestion) {
        return <div className="loading-spinner">טוען משחק...</div>;
    }
    
    const { question, imageUrl } = currentQuestion;

    return (
        <div className="game-container nikkud-game">
            <div className="progress-bar">
                <div className="progress" style={{ width: `${(score / QUESTIONS_PER_SESSION) * 100}%` }}></div>
            </div>
            
            <h2 className="question-sentence">{question.sentence}</h2>
            
            <div className="image-container">
                <img src={imageUrl} alt={question.imageDescription} className="game-image"/>
            </div>

            <div className="options-container">
                {question.options.map((option, index) => (
                    <button 
                        key={index}
                        className={`option-button ${isCorrect === true && option === question.correctAnswer ? 'correct' : ''} ${isCorrect === false && option !== question.correctAnswer ? 'incorrect' : ''}`}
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