import React, { useState, useEffect, useRef, useCallback } from 'react';
import { generateLetterQuestion } from '../services/geminiService';
import { LetterQuestion } from '../types';
import { playSound, speakHebrew } from '../services/audioService';
import { LoaderCircle } from 'lucide-react';

interface GameLettersProps {
    onGameComplete: (score: number) => void;
}

const SESSION_LENGTH = 5;
const BUFFER_SIZE = 3;
const API_THROTTLE_MS = 2000;

interface QueuedQuestion {
    question: LetterQuestion;
    imageUrl: string;
}

const GameLetters: React.FC<GameLettersProps> = ({ onGameComplete }) => {
    const [currentQuestion, setCurrentQuestion] = useState<QueuedQuestion | null>(null);
    const [score, setScore] = useState(0);
    const [questionsAnswered, setQuestionsAnswered] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isTransitioning, setIsTransitioning] = useState(false);

    const questionQueue = useRef<QueuedQuestion[]>([]);
    const isFetching = useRef(false);
    const excludedWords = useRef<string[]>([]);

    const fillBuffer = useCallback(async () => {
        if (isFetching.current || questionQueue.current.length >= BUFFER_SIZE) {
            return;
        }

        isFetching.current = true;
        try {
            while (questionQueue.current.length < BUFFER_SIZE) {
                const question = await generateLetterQuestion(excludedWords.current);
                excludedWords.current.push(question.correctAnswer);
                
                const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(question.imageDescription)}?seed=${Math.random()}`;

                const image = new Image();
                image.src = imageUrl;

                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = reject;
                });
                
                const newQueuedQuestion: QueuedQuestion = { question, imageUrl };
                
                if (questionQueue.current.length < BUFFER_SIZE) {
                    questionQueue.current.push(newQueuedQuestion);
                }
                 // Throttle API calls
                 await new Promise(resolve => setTimeout(resolve, API_THROTTLE_MS));
            }
        } catch (error) {
            console.error("Error pre-fetching question:", error);
        } finally {
            isFetching.current = false;
        }
    }, []);

    useEffect(() => {
        fillBuffer();
    }, [fillBuffer]);

    useEffect(() => {
        if (!currentQuestion && questionQueue.current.length > 0) {
            const nextQuestion = questionQueue.current.shift();
            if (nextQuestion) {
                setCurrentQuestion(nextQuestion);
                setIsLoading(false);
                speakHebrew(`מצא את האות ${nextQuestion.question.correctAnswer}`);
            }
            fillBuffer();
        }
    }, [currentQuestion, fillBuffer]);


    const handleAnswer = (answer: string) => {
        if (isTransitioning) return;

        if (answer === currentQuestion?.question.correctAnswer) {
            playSound('correct');
            setScore(prev => prev + 10);
        } else {
            playSound('wrong');
        }

        setQuestionsAnswered(prev => prev + 1);
        setIsTransitioning(true);

        setTimeout(() => {
            if (questionsAnswered + 1 >= SESSION_LENGTH) {
                onGameComplete(score + (answer === currentQuestion?.question.correctAnswer ? 10 : 0));
            } else {
                const nextQuestion = questionQueue.current.shift();
                if (nextQuestion) {
                    setCurrentQuestion(nextQuestion);
                    speakHebrew(`מצא את האות ${nextQuestion.question.correctAnswer}`);
                    fillBuffer();
                } else {
                    setIsLoading(true); // show loader if queue is empty
                }
                setIsTransitioning(false);
            }
        }, 1000);
    };

    if (isLoading || !currentQuestion) {
        return (
            <div className="flex justify-center items-center h-screen bg-blue-100">
                <LoaderCircle className="animate-spin text-blue-500" size={64} />
                <p className="text-2xl ml-4">טוען שאלות...</p>
            </div>
        );
    }

    const { question, imageUrl } = currentQuestion;

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-sky-100 p-4">
            <h1 className="text-4xl font-bold text-blue-800 mb-4">מצא את האות</h1>
            <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-6">
                <img src={imageUrl} alt={question.imageDescription} className="w-full h-64 object-cover rounded-md mb-6" />
                <div className="grid grid-cols-2 gap-4">
                    {question.options.map((option) => (
                        <button
                            key={option}
                            onClick={() => handleAnswer(option)}
                            className={`p-4 text-3xl font-bold text-white rounded-lg shadow-md transition-transform transform hover:scale-105 ${
                                isTransitioning ? 'bg-gray-400' : 'bg-blue-500 hover:bg-blue-600'
                            }`}
                            disabled={isTransitioning}
                        >
                            {option}
                        </button>
                    ))}
                </div>
            </div>
            <div className="absolute top-4 right-4 text-2xl font-bold text-yellow-500">
                ניקוד: {score}
            </div>
        </div>
    );
};

export default GameLetters;
