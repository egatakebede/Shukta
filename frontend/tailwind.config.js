/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'light-primary': '#1D4ED8',
        'light-on-primary': '#FFFFFF',
        'light-primary-container': '#1E40AF',
        'light-secondary': '#0F766E',
        'light-on-secondary': '#FFFFFF',
        'light-error': '#E11D48',
        'light-on-error': '#FFFFFF',
        'light-error-container': '#FFE4E6',
        'light-on-error-container': '#9F1239',
        'light-surface': '#F9FAFB',
        'light-on-surface': '#1F2937',
        'light-surface-container-lowest': '#FFFFFF',
        'light-surface-container-low': '#EFF6FF',
        'light-surface-container': '#F3F4F6',
        'light-on-surface-variant': '#4B5563',
        'light-outline': '#6B7280',
        'light-outline-variant': '#D1D5DB',
        'light-inverse-surface': '#1F2937',
        'light-inverse-on-surface': '#F9FAFB',
      },
      fontFamily: {
        'title': ['"Inter"', 'sans-serif'],
        'body': ['"Inter"', 'sans-serif'],
        'label': ['"Inter"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
