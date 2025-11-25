
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SentenceQuestion } from '../types';
import { generateSentenceQuestion } from '../services/geminiService';
import { preloadImage } from '../services/imageService';
import { speak, playSound } from '../services/audioService';

interface GameSentencesProps {
    onComplete: (success: boolean) => void;
}

const QUESTIONS_PER_SESSION = 5;
const API_THROTTLE_MS = 2000;

const GameSentences: React.FC<GameSentencesProps> = ({ onComplete }) => {
    const [currentQuestion, setCurrentQuestion] = useState<SentenceQuestion | null>(null);
    const [score, setScore] = useState(0);
    const [usedWords, setUsedWords] = useState<string[]>([]); // To avoid repeating the main concept
    const [selectedParts, setSelectedParts] = useState<string[]>([]);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

    const queue = useRef<SentenceQuestion[]>([]);
    const isFetching = useRef(false);
    const lastApiCall = useRef<number>(0);

    const popQuestion = useCallback(() => {
        const nextQuestion = queue.current.shift();
        setCurrentQuestion(nextQuestion || null);
        setSelectedParts([]);
        setIsCorrect(null);
        if (nextQuestion) {
            speak('בוא נרכיב משפט');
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
            const newQuestion = await generateSentenceQuestion(usedWords);
            
            // Use the first word of the correct sentence as the "used word" to avoid topic repetition.
            if (newQuestion.correctOrder.length > 0) {
                 setUsedWords(prev => [...prev, newQuestion.correctOrder[0]]);
            }

            // Preload the image before adding to queue
            const seed = `${newQuestion.imageDescription}`;
            await preloadImage(seed);
            
            queue.current.push(newQuestion);

            if (!currentQuestion) {
                popQuestion();
            }
        } catch (error) {
            console.error("Failed to generate sentence question:", error);
        } finally {
            isFetching.current = false;
        }
    }, [usedWords, currentQuestion, popQuestion]);

    useEffect(() => {
        fillBuffer();
        const interval = setInterval(fillBuffer, API_THROTTLE_MS);
        return () => clearInterval(interval);
    }, [fillBuffer]);

    const handleSelectPart = (part: string) => {
        if (isCorrect !== null) return;
        setSelectedParts(prev => [...prev, part]);
    };
    
    useEffect(() => {
        if (!currentQuestion || selectedParts.length !== currentQuestion.correctOrder.length) {
            return;
        }

        const isOrderCorrect = JSON.stringify(selectedParts) === JSON.stringify(currentQuestion.correctOrder);
        setIsCorrect(isOrderCorrect);

        if (isOrderCorrect) {
            playSound('correct');
            const sentence = currentQuestion.correctOrder.join(' ');
            speak(sentence);
            
            const newScore = score + 1;
            if (newScore >= QUESTIONS_PER_SESSION) {
                setTimeout(() => onComplete(true), 2000);
            } else {
                setScore(newScore);
                setTimeout(() => {
                    popQuestion();
                    fillBuffer();
                }, 2000);
            }
        } else {
            playSound('incorrect');
            speak('סדר המילים לא נכון, נסה שוב');
            setTimeout(() => {
                setSelectedParts([]);
                setIsCorrect(null);
            }, 1500);
        }

    }, [selectedParts, currentQuestion, score, onComplete, popQuestion, fillBuffer]);

    if (!currentQuestion) {
        return <div className="loading-spinner">טוען...</div>;
    }
    
    const seed = `${currentQuestion.imageDescription}`;
    const imageUrl = `https://api.unsplash.com/random/800x600?${seed}`;

    return (
        <div className="game-container sentence-game">
            <div className="progress-bar">
                <div className="progress" style={{ width: `${(score / QUESTIONS_PER_SESSION) * 100}%` }}></div>
            </div>
            
            <div className="sentence-display-area">
                {selectedParts.join(' ')}
            </div>
            
            <div className="image-container">
                <img src={imageUrl} alt={currentQuestion.imageDescription} className="game-image"/>
            </div>

            <div className="options-container">
                {currentQuestion.sentenceParts
                    .filter(part => !selectedParts.includes(part))
                    .map((part, index) => (
                    <button 
                        key={index}
                        className="option-button"
                        onClick={() => handleSelectPart(part)}
                        disabled={isCorrect !== null}
                    >
                        {part}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default GameSentences;
