const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

const createOscillator = (type: 'sine' | 'square' | 'sawtooth' | 'triangle', frequency: number) => {
    const oscillator = audioContext.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    return oscillator;
};

const play = (oscillator: OscillatorNode, duration: number) => {
    oscillator.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
};

export const speakHebrew = (text: string) => {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'he-IL';
        window.speechSynthesis.speak(utterance);
    } else {
        console.error('Speech synthesis not supported');
    }
};

export const playSound = (type: 'correct' | 'wrong' | 'click' | 'win') => {
    switch (type) {
        case 'correct':
            const correctOscillator = createOscillator('sine', 600);
            play(correctOscillator, 0.1);
            const correctOscillator2 = createOscillator('sine', 800);
            setTimeout(() => play(correctOscillator2, 0.1), 100);
            break;
        case 'wrong':
            const wrongOscillator = createOscillator('sawtooth', 200);
            play(wrongOscillator, 0.2);
            break;
        case 'click':
            const clickOscillator = createOscillator('triangle', 300);
            play(clickOscillator, 0.05);
            break;
        case 'win':
            const winOscillator = createOscillator('sine', 440);
            play(winOscillator, 0.1);
            const winOscillator2 = createOscillator('sine', 660);
            setTimeout(() => play(winOscillator2, 0.1), 100);
            const winOscillator3 = createOscillator('sine', 880);
            setTimeout(() => play(winOscillator3, 0.2), 200);
            break;
    }
};
