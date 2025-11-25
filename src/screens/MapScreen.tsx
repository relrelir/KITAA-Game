import React, { useState } from 'react';
import { GameType, UserProgress } from '../types';
import { Lock, Star, Play } from 'lucide-react';

interface MapScreenProps {
    progress: UserProgress;
    onStartGame: (game: GameType, level: number) => void;
}

const gameNodes = [
    { id: GameType.LETTERS, name: 'אותיות', cx: 100, cy: 150, levels: 5 },
    { id: GameType.NIKKUD, name: 'ניקוד', cx: 300, cy: 250, levels: 5 },
    { id: GameType.SENTENCES, name: 'משפטים', cx: 500, cy: 150, levels: 5 },
];

const LevelSelectionPopup: React.FC<{
    gameName: string;
    levels: number;
    unlockedLevel: number;
    onSelectLevel: (level: number) => void;
    onClose: () => void;
}> = ({ gameName, levels, unlockedLevel, onSelectLevel, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
        <div className="bg-white p-8 rounded-lg shadow-xl text-center">
            <h2 className="text-3xl font-bold mb-6">בחר שלב: {gameName}</h2>
            <div className="flex justify-center gap-4 mb-6">
                {Array.from({ length: levels }, (_, i) => i + 1).map(level => (
                    <button
                        key={level}
                        onClick={() => onSelectLevel(level)}
                        disabled={level > unlockedLevel}
                        className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        {level > unlockedLevel ? <Lock size={24} /> : level}
                    </button>
                ))}
            </div>
            <button onClick={onClose} className="px-6 py-2 bg-red-500 text-white rounded-lg">
                סגור
            </button>
        </div>
    </div>
);


const MapScreen: React.FC<MapScreenProps> = ({ progress, onStartGame }) => {
    const [selectedGame, setSelectedGame] = useState<typeof gameNodes[0] | null>(null);

    const handleNodeClick = (node: typeof gameNodes[0]) => {
        setSelectedGame(node);
    };

    const handleSelectLevel = (level: number) => {
        if(selectedGame){
            onStartGame(selectedGame.id, level);
            setSelectedGame(null);
        }
    };


    return (
        <div className="w-full h-screen bg-green-100 flex flex-col items-center justify-center">
            <h1 className="text-5xl font-bold text-green-800 mb-8">עיר האלף-בית</h1>
            <svg viewBox="0 0 600 400" className="w-full max-w-4xl">
                <path d="M 100 150 C 200 200, 200 300, 300 250" stroke="gray" strokeWidth="3" fill="transparent" strokeDasharray="5,5" />
                <path d="M 300 250 C 400 200, 400 100, 500 150" stroke="gray" strokeWidth="3" fill="transparent" strokeDasharray="5,5" />

                {gameNodes.map(node => (
                    <g key={node.id} onClick={() => handleNodeClick(node)} className="cursor-pointer">
                        <circle cx={node.cx} cy={node.cy} r="40" fill="#4ade80" stroke="#15803d" strokeWidth="4" />
                        <Play x={node.cx - 15} y={node.cy - 15} size={30} color="white" />
                        <text x={node.cx} y={node.cy + 60} textAnchor="middle" fontSize="20" fill="#15803d">{node.name}</text>
                        <g>
                           {Array.from({ length: progress.unlockedLevels[node.id] -1 }).map((_, i) => (
                                <Star key={i} x={node.cx - 25 + i * 20} y={node.cy + 70} size={15} color="gold" fill="gold" />
                           ))}
                        </g>
                    </g>
                ))}
            </svg>
            <div className="absolute top-4 right-4 bg-yellow-400 p-2 rounded-lg text-xl">
                💰 {progress.coins}
            </div>

            {selectedGame && (
                <LevelSelectionPopup
                    gameName={selectedGame.name}
                    levels={selectedGame.levels}
                    unlockedLevel={progress.unlockedLevels[selectedGame.id]}
                    onSelectLevel={handleSelectLevel}
                    onClose={() => setSelectedGame(null)}
                />
            )}
        </div>
    );
};

export default MapScreen;
