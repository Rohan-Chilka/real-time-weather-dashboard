# Atmosphere — Real-Time Weather Dashboard

A modern, responsive **Real-Time Weather Dashboard** built with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** using the **Fetch API**, `async/await`, and the **Open-Meteo REST API** (no frameworks, no backend, and no API key required).

---

## Features

- **Real-Time Weather Search**: Search any valid city worldwide by pressing `Enter` or clicking the **Search** button, or use quick-view city chips.
- **Default City Load**: Automatically loads real-time weather for **London** when the application opens.
- **Comprehensive Weather Metrics**:
  - Current temperature (`°C`), apparent ("Feels Like") temperature (`°C`), and daily high/low (`°C`)
  - Weather condition label with dynamic day/night SVG icons
  - Relative humidity (`%`) with comfort indicator
  - Wind speed (`km/h`) and compass direction (`N`–`NW` + degrees)
- **Weather Highlights & 5-Day Outlook**:
  - Max UV Index with risk classification badge (`Low`, `Moderate`, `High`, `Very High`)
  - Local Sunrise & Sunset times
  - Current precipitation (`mm`) and daily rain probability (`%`)
  - Surface atmospheric pressure (`hPa`) and cloud cover (`%`)
  - 5-day forecast strip with icons and daily min/max temperatures
- **Refresh Control**: Dedicated refresh button to re-fetch live weather data for the active city.
- **Robust Error Handling & Loading Feedback**:
  - Validates empty inputs before making network requests
  - Handles unknown/invalid city names with clear feedback
  - Handles network failures, HTTP errors, and request timeouts (`AbortController`)
  - Displays a loading indicator and disables duplicate submissions while fetching
- **Responsive Design**: Adapts smoothly across desktop, tablet, and mobile screens with dynamic weather-aware themes.

---

## Project Structure

```text
c:\Asynchronous JavaScript & RESTful APIs (Task 4)/
├── index.html   # Semantic HTML5 layout, search bar, weather cards, highlights, and forecast containers
├── style.css    # Responsive CSS3 Grid/Flexbox layout, glassmorphic cards, dynamic themes, and animations
├── script.js    # Vanilla JS Fetch API calls, async/await orchestration, JSON parsing, error handling, and DOM updates
└── README.md    # Project documentation and API architecture guide
```

---

## API Endpoints Used (Open-Meteo)

This application integrates two public **Open-Meteo REST API** endpoints (free for non-commercial use, no API key required):

1. **Geocoding API** (converts a city name into latitude, longitude, country, and timezone):
   ```text
   https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1&language=en&format=json
   ```
2. **Weather Forecast API** (retrieves real-time current conditions and 5-day daily forecast):
   ```text
   https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max&timezone=auto&forecast_days=5
   ```

---

## How Asynchronous JavaScript & Error Handling Work

- **Fetch API & `async/await`**:
  - `fetchCityCoordinates(cityName)` and `fetchWeatherByCoordinates(latitude, longitude)` are `async` functions that use `await fetch(...)` wrapped inside `fetchJsonWithTimeout()` with an `AbortController` (`10s` timeout).
  - `loadWeatherForCity()` chains the two requests sequentially: first resolving the city name into coordinates, then fetching weather data for those coordinates.
- **JSON Parsing & Nested Object Extraction**:
  - Responses are parsed via `await response.json()`.
  - Geocoding data is extracted from `data.results[0]` (`name`, `country`, `admin1`, `latitude`, `longitude`, `timezone`).
  - Weather metrics are extracted from nested `data.current`, `data.current_units`, and `data.daily` arrays (e.g. `daily.temperature_2m_max[0]`, `daily.sunrise[0]`, `daily.weather_code[i]`), with type checks and safe fallbacks (`--`) to prevent crashes if optional fields are missing.
- **Error Handling**:
  - **Empty input**: Trims input and shows a validation error banner without sending an API request.
  - **Invalid city**: Checks if `data.results` is missing or empty and throws a descriptive user-facing error.
  - **HTTP / Network / Timeout errors**: Checks `response.ok`, catches `AbortError` timeouts and `TypeError` network failures in `try...catch...finally`, and always resets the loading indicator in `finally`.

---

## How to Run Locally

Because the app uses standard HTML, CSS, and Vanilla JS without a build step, you can run it in either of two ways:

1. **Using a local static server** (recommended):
   ```powershell
   python -m http.server 8080
   ```
   Then open `http://localhost:8080` in your browser.
2. **Or** open `index.html` directly in any modern web browser.
