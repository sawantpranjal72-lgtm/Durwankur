/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        surface: "#f7f8fb",
        brand: "#2563eb",
        mint: "#0f9f6e",
        amber: "#f59e0b"
      },
      boxShadow: {
        panel: "0 10px 30px rgba(23, 32, 51, 0.08)"
      }
    }
  },
  plugins: []
};
