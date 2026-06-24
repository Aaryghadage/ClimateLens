# 🌤️ Advanced Modern Weather Dashboard

A highly professional, responsive, and feature-rich weather dashboard built with HTML, CSS, and Vanilla JavaScript. This application is designed to be a comprehensive portfolio piece demonstrating API integration, dynamic data visualization, and advanced UI/UX principles.

## ✨ Key Features

### 📊 Advanced Data Visualization
- **Interactive Charts**: Utilizes **Chart.js** to display a sleek 24-hour temperature trend graph.
- **Hourly Timeline**: A touch-friendly, horizontally scrollable timeline showing exactly what the weather will look like every 3 hours.
- **Comprehensive Metrics**: Displays not just temperature, but also Air Quality Index (AQI), UV Index, Visibility, Humidity, Wind Speed, and 'Feels Like' temperature.

### ⚡ Professional Utility
- **PDF Report Generation**: Users can instantly export current weather data and the 5-day forecast into a cleanly formatted, downloadable PDF using **html2pdf.js**.
- **Dynamic Weather Alerts**: A custom logic engine scans the upcoming 48-hour forecast and automatically generates realistic warning banners for extreme weather (e.g., Heavy Rain, High Winds).

### 🗺️ Location & Navigation
- **Live Geolocation**: One-click "Live Location" button fetches the user's exact coordinates using the browser's Geolocation API.
- **Autocomplete Search**: Intelligently predicts and suggests city names as the user types, powered by Open-Meteo's Geocoding API.
- **Interactive Map**: Seamless **Leaflet.js** integration dynamically drops a pin on the exact coordinates of the searched city.

### 🎨 Premium UI/UX
- **True Fluid Responsiveness**: Built with modern CSS `clamp()` functions, ensuring typography, margins, and grids smoothly scale to look perfect on massive 4K desktop monitors and small mobile phone screens alike.
- **Day/Night Cycle Tracking**: Calculates the exact local time of the searched city and displays a dynamic Sun/Moon progress bar visualizing daylight hours.
- **Dynamic Theming**: Includes a premium Dark Mode and Light Mode toggle. The application background automatically changes its animated gradient and CSS weather effects (like rain overlays) based on real-time conditions.
- **Persistent Storage**: Saves recent search history and "Favorite" cities to the browser's `localStorage` for quick access.

## 🛠️ Tech Stack & Dependencies

- **Frontend Core**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **APIs**: 
  - [Open-Meteo Weather API](https://open-meteo.com/) (No API key required)
  - [Open-Meteo Geocoding API](https://open-meteo.com/)
  - [Open-Meteo Air Quality API](https://open-meteo.com/)
- **Libraries (Loaded via CDN)**:
  - **Chart.js**: For data graphing.
  - **Leaflet.js**: For interactive maps.
  - **Lottie-Web**: For lightweight, scalable animated weather icons.
  - **html2pdf.js**: For PDF export functionality.

## 🚀 Getting Started

Because this project utilizes standard web technologies and free, key-less APIs, running it is incredibly simple:

1. Clone or download the repository.
2. Open the `index.html` file in any modern web browser (Chrome, Firefox, Safari, Edge).
3. *No Node.js, `npm install`, or local server setup is strictly required!*

## 📱 Mobile Accessibility

The dashboard is built with a mobile-first mindset. On smaller screens, the complex grid layout intelligently collapses into a smooth vertical feed, navigation elements wrap cleanly, and the hourly timeline becomes swipeable, ensuring a native app-like experience on any device.
