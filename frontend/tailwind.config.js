/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
    theme: {
    extend: {
      colors: {
      primary: '#DB0F24',  //Crimson Red / Deep Red
      navy: '#13123F',    //Deep Navy Blue / Midnight Blue
      black: '#000000',   //Pure Black
      whitee: '#FFFFFF',  //Pure White
    },
   },
  },
  plugins: [],
};