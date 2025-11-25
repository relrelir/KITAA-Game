import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SentenceQuestion } from '../types';
import { generateSentenceQuestion } from '../services/geminiService';
import { preloadImage } from '../services/imageService';
import { speakHebrew, playSound } from '../services/audioService';

interface GameSentencesProps {
    onComplete: (success: boolean) => void;
}

const QUESTIONS_PER_SESSION = 5;
const API_THROTTLE_MS = 2000;
const BUFFER_SIZE = 3;

interface QueuedSentenceQuestion {
    question: SentenceQuestion;
    imageUrl: string;
}

const GameSentences: React.FC<GameSentencesProps> = ({ onComplete }) => {
    const [currentQuestion, setCurrentQuestion] = useState<QueuedSentenceQuestion | null>(null);
    const [score, setScore] = useState(0);
    const [selectedParts, setSelectedParts] = useState<string[]>([]);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

    const queue = useRef<QueuedSentenceQuestion[]>([]);
    const usedWords = useRef<string[]>([]);
    const isFetching = useRef(false);
    const lastApiCall = useRef<number>(0);

    const popQuestion = useCallback(() => {
        const nextQuestion = queue.current.shift();
        setCurrentQuestion(nextQuestion || null);
        setSelectedParts([]);
        setIsCorrect(null);
        if (nextQuestion) {
            speakHebrew('בוא נרכיב משפט');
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
            const question = await generateSentenceQuestion(usedWords.current);
            if (question.correctOrder.length > 0) {
                 usedWords.current.push(question.correctOrder[0]); // Use first word to avoid topic repetition
            }

            const seed = question.imageDescription;
            const imageUrl = `https://api.unsplash.com/random/800x600?${seed}`;
            
            await preloadImage(imageUrl);
            
            queue.current.push({ question, imageUrl });

            if (!currentQuestion) {
                popQuestion();
            }
        } catch (error) {
            console.error("Failed to generate sentence question:", error);
        } finally {
            isFetching.current = false;
        }
    }, [currentQuestion, popQuestion]);

    useEffect(() => {
        fillBuffer();
        const interval = setInterval(fillBuffer, API_THROTTLE_MS + 100);
        return () => clearInterval(interval);
    }, [fillBuffer]);

    const handleSelectPart = (part: string) => {
        if (isCorrect !== null || !currentQuestion) return;

        const newSelectedParts = [...selectedParts, part];
        setSelectedParts(newSelectedParts);

        // Check for correctness only when the sentence is fully formed
        if (newSelectedParts.length === currentQuestion.question.correctOrder.length) {
            const isOrderCorrect = JSON.stringify(newSelectedParts) === JSON.stringify(currentQuestion.question.correctOrder);
            setIsCorrect(isOrderCorrect);

            if (isOrderCorrect) {
                playSound('correct');
                const sentence = currentQuestion.question.correctOrder.join(' ');
                speakHebrew(sentence);
                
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
                speakHebrew('סדר המילים לא נכון, נסה שוב');
                setTimeout(() => {
                    setSelectedParts([]);
                    setIsCorrect(null);
                }, 1500);
            }
        }
    };

    if (!currentQuestion) {
        return <div className="loading-spinner">טוען משחק...</div>;
    }
    
    const { question, imageUrl } = currentQuestion;
    const availableParts = question.sentenceParts.filter(p => !selectedParts.find(sp => sp === p));


    return (
        <div className="game-container sentence-game">
            <div className="progress-bar">
                <div className="progress" style={{ width: `${(score / QUESTIONS_PER_SESSION) * 100}%` }}></div>
            </div>
            
            <div className="sentence-display-area">
                {selectedParts.join(' ') || '...'}
            </div>
            
            <div className="image-container">
                <img src={imageUrl} alt={question.imageDescription} className="game-image"/>
            </div>

            <div className="options-container">
                {availableParts.map((part) => (
                    <button 
                        key={part}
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