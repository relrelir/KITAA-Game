import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // טעינת משתני הסביבה לפי ה-mode הנוכחי (למשל development)
  // הפרמטר השלישי '' אומר לטעון את כל המשתנים, לא רק אלו שמתחילים ב-VITE_
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    define: {
      // כעת env מכיל את הערכים מתוך קובץ ה-.env שלך
      'process.env.VITE_GEMINI_API_KEY': JSON.stringify(env.VITE_GEMINI_API_KEY)
    }
  }
})