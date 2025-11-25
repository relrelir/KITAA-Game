export enum GameType {
    LETTERS,
    NIKKUD,
    SENTENCES,
}

export interface UserProgress {
    coins: number;
    badges: string[];
    unlockedLevels: Record<GameType, number>;
}

export interface Question {
    options: string[];
    imageDescription: string;
}

export interface LetterQuestion extends Question {
    correctAnswer: string;
}

export interface NikkudQuestion extends Question {
    sentence: string;
    correctAnswer: string;
}

export interface SentenceQuestion extends Question {
    sentenceParts: string[];
    correctOrder: string[];
}
