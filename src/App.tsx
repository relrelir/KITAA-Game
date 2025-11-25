import React, { useState, useEffect } from 'react';
import MapScreen from './screens/MapScreen';
import GameLetters from './screens/GameLetters';
import { GameType, UserProgress } from './types';

const App: React.FC = () => {
    const [screen, setScreen] = useState<'map' | 'game'>('map');
    const [activeGame, setActiveGame] = useState<GameType | null>(null);
    const [progress, setProgress] = useState<UserProgress>(() => {
        const savedProgress = localStorage.getItem('userProgress');
        if (savedProgress) {
            return JSON.parse(savedProgress);
        }
        return {
            coins: 0,
            badges: [],
            unlockedLevels: {
                [GameType.LETTERS]: 1,
                [GameType.NIKKUD]: 1,
                [GameType.SENTENCES]: 1,
            },
        };
    });

    useEffect(() => {
        localStorage.setItem('userProgress', JSON.stringify(progress));
    }, [progress]);

    const handleStartGame = (game: GameType, level: number) => {
        console.log(`Starting ${game} level ${level}`);
        setActiveGame(game);
        setScreen('game');
    };

    const handleGameComplete = (score: number) => {
        setScreen('map');
        setActiveGame(null);
        setProgress(prev => {
            const newCoins = prev.coins + score;
            const currentLevel = prev.unlockedLevels[activeGame!];
            
            // Unlock next level if score is good enough (e.g., > 50%)
            const newUnlockedLevels = { ...prev.unlockedLevels };
            if (score > 25 && activeGame !== null && currentLevel < 5) {
                 newUnlockedLevels[activeGame] = currentLevel + 1;
            }

            return {
                ...prev,
                coins: newCoins,
                unlockedLevels: newUnlockedLevels,
            };
        });
    };

    const renderGame = () => {
        switch (activeGame) {
            case GameType.LETTERS:
                return <GameLetters onGameComplete={handleGameComplete} />;
            // Add cases for NIKKUD and SENTENCES here
            // case GameType.NIKKUD:
            //     return <GameNikkud onGameComplete={handleGameComplete} />;
            // case GameType.SENTENCES:
            //     return <GameSentences onGameComplete={handleGameComplete} />;
            default:
                setScreen('map');
                return null;
        }
    };

    return (
        <div>
            {screen === 'map' && <MapScreen progress={progress} onStartGame={handleStartGame} />}
            {screen === 'game' && renderGame()}
        </div>
    );
};

export default App;
