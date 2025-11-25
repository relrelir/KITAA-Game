
// src/services/imageService.ts

/**
 * Preloads an image from Unsplash to cache it before it's displayed.
 * @param seed - A string seed to get a consistent "random" image from Unsplash.
 * @returns A promise that resolves when the image is loaded or rejects on error.
 */
export const preloadImage = (seed: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = `https://api.unsplash.com/random/800x600?${seed}`;
        img.src = url;
        img.onload = () => resolve();
        img.onerror = (err) => reject(err);
    });
};
