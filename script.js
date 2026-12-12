/**
 * Atmosphere — Real-Time Weather Dashboard
 * Vanilla JavaScript (ES6+) using Fetch API and async/await
 *
 * REST APIs Used (Open-Meteo — Free, No API Key Required):
 * 1. Geocoding API: https://geocoding-api.open-meteo.com/v1/search
 * 2. Weather Forecast API: https://api.open-meteo.com/v1/forecast
 */

'use strict';

/* ==========================================================================
   Configuration & Application State
   ========================================================================== */
const API_ENDPOINTS = {
  GEOCODING: 'https://geocoding-api.open-meteo.com/v1/search',
  FORECAST: 'https://api.open-meteo.com/v1/forecast',
};

const DEFAULT_CITY = 'London';
const REQUEST_TIMEOUT_MS = 10000;

const appState = {
  currentCityQuery: DEFAULT_CITY,
  activeLocation: null,
  isFetching: false,
};

/* ==========================================================================
   DOM Element References
   ========================================================================== */
const elements = {
  body: document.body,
  searchForm: document.getElementById('search-form'),
  cityInput: document.getElementById('city-input'),
  searchBtn: document.getElementById('search-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  cityChips: document.querySelectorAll('.city-chip'),

  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  dismissErrorBtn: document.getElementById('dismiss-error-btn'),

  loadingIndicator: document.getElementById('loading-indicator'),
  loadingText: document.getElementById('loading-text'),
  dashboardContent: document.getElementById('dashboard-content'),

  // Hero Card Elements
  locationCoords: document.getElementById('location-coords'),
  cityName: document.getElementById('city-name'),
  countryName: document.getElementById('country-name'),
  currentDate: document.getElementById('current-date'),
  weatherIconContainer: document.getElementById('weather-icon-container'),
  weatherCondition: document.getElementById('weather-condition'),
  currentTemp: document.getElementById('current-temp'),
  tempUnit: document.getElementById('temp-unit'),
  heroFeelsLike: document.getElementById('hero-feels-like'),
  heroHighLow: document.getElementById('hero-high-low'),

  // Primary Metrics Elements
  humidityValue: document.getElementById('humidity-value'),
  humidityNote: document.getElementById('humidity-note'),
  windValue: document.getElementById('wind-value'),
  windDirection: document.getElementById('wind-direction'),
  feelsLikeValue: document.getElementById('feels-like-value'),
  feelsLikeNote: document.getElementById('feels-like-note'),
  tempMaxValue: document.getElementById('temp-max-value'),
  tempMinValue: document.getElementById('temp-min-value'),
  tempRangeNote: document.getElementById('temp-range-note'),

  // Highlights Elements
  highlightSummary: document.getElementById('highlight-summary'),
  uvValue: document.getElementById('uv-value'),
  uvBadge: document.getElementById('uv-badge'),
  uvNote: document.getElementById('uv-note'),
  sunriseValue: document.getElementById('sunrise-value'),
  sunsetValue: document.getElementById('sunset-value'),
  precipValue: document.getElementById('precip-value'),
  precipProbBadge: document.getElementById('precip-prob-badge'),
  precipNote: document.getElementById('precip-note'),
  pressureValue: document.getElementById('pressure-value'),
  cloudCoverBadge: document.getElementById('cloud-cover-badge'),
  pressureNote: document.getElementById('pressure-note'),

  // 5-Day Forecast & Footer
  forecastGrid: document.getElementById('forecast-grid'),
  lastUpdated: document.getElementById('last-updated'),
};

/* ==========================================================================
   WMO Weather Code Mapping & Inline SVG Icon Library
   ========================================================================== */
const SVG_ICONS = {
  clearDay: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="14" fill="url(#sunGrad)" />
      <g stroke="#FCD34D" stroke-width="3" stroke-linecap="round">
        <line x1="32" y1="6" x2="32" y2="12" />
        <line x1="32" y1="52" x2="32" y2="58" />
        <line x1="6" y1="32" x2="12" y2="32" />
        <line x1="52" y1="32" x2="58" y2="32" />
        <line x1="13.6" y1="13.6" x2="17.8" y2="17.8" />
        <line x1="46.2" y1="46.2" x2="50.4" y2="50.4" />
        <line x1="50.4" y1="13.6" x2="46.2" y2="17.8" />
        <line x1="17.8" y1="46.2" x2="13.6" y2="50.4" />
      </g>
      <defs>
        <linearGradient id="sunGrad" x1="18" y1="18" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop stop-color="#FEF08A" />
          <stop offset="1" stop-color="#F59E0B" />
        </linearGradient>
      </defs>
    </svg>`,

  clearNight: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M41.5 14.5C32.2 14.5 24.7 22 24.7 31.3C24.7 40.6 32.2 48.1 41.5 48.1C44.9 48.1 48 47.1 50.6 45.4C47.7 49.4 42.9 52 37.5 52C28.4 52 21 44.6 21 35.5C21 26.4 28.4 19 37.5 19C38.9 19 40.2 19.2 41.5 19.5V14.5Z" fill="url(#moonGrad)" />
      <circle cx="47" cy="18" r="2" fill="#E0E7FF" />
      <circle cx="52" cy="28" r="1.5" fill="#C7D2FE" />
      <defs>
        <linearGradient id="moonGrad" x1="21" y1="14.5" x2="50.6" y2="52" gradientUnits="userSpaceOnUse">
          <stop stop-color="#E0E7FF" />
          <stop offset="1" stop-color="#818CF8" />
        </linearGradient>
      </defs>
    </svg>`,

  partlyCloudyDay: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="24" r="10" fill="#FBBF24" />
      <path d="M20 48H46C50.4 48 54 44.4 54 40C54 35.8 50.7 32.3 46.6 32C45.3 26.8 40.6 23 35 23C28.4 23 23 28.4 23 35C23 35.4 23 35.8 23.1 36.1C18.5 36.8 15 40.7 15 45.5C15 46.9 16.1 48 17.5 48H20Z" fill="url(#cloudLight)" />
      <defs>
        <linearGradient id="cloudLight" x1="15" y1="23" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop stop-color="#FFFFFF" />
          <stop offset="1" stop-color="#CBD5E1" />
        </linearGradient>
      </defs>
    </svg>`,

  partlyCloudyNight: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M27 14C21.5 14 17 18.5 17 24C17 28.8 20.4 32.8 25 33.8C26.5 28.8 31 25 36.5 25C36.8 25 37.1 25 37.4 25.1C36.5 18.9 32.2 14 27 14Z" fill="#A5B4FC" />
      <path d="M20 48H46C50.4 48 54 44.4 54 40C54 35.8 50.7 32.3 46.6 32C45.3 26.8 40.6 23 35 23C28.4 23 23 28.4 23 35C23 35.4 23 35.8 23.1 36.1C18.5 36.8 15 40.7 15 45.5C15 46.9 16.1 48 17.5 48H20Z" fill="url(#cloudNight)" />
      <defs>
        <linearGradient id="cloudNight" x1="15" y1="23" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop stop-color="#E2E8F0" />
          <stop offset="1" stop-color="#94A3B8" />
        </linearGradient>
      </defs>
    </svg>`,

  cloudy: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 46H47C51.4 46 55 42.4 55 38C55 33.8 51.7 30.3 47.6 30C46.3 24.4 41.2 20 35 20C27.8 20 22 25.8 22 33C22 33.4 22 33.8 22.1 34.2C17.5 34.9 14 38.8 14 43.5C14 44.9 15.1 46 16.5 46H16Z" fill="url(#overcastGrad)" />
      <defs>
        <linearGradient id="overcastGrad" x1="14" y1="20" x2="55" y2="46" gradientUnits="userSpaceOnUse">
          <stop stop-color="#F1F5F9" />
          <stop offset="1" stop-color="#94A3B8" />
        </linearGradient>
      </defs>
    </svg>`,

  fog: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M17 34H47C50.9 34 54 30.9 54 27C54 23.3 51.1 20.3 47.5 20C46.2 15.4 42 12 37 12C30.9 12 26 16.9 26 23C26 23.3 26 23.6 26.1 23.9C22.1 24.5 19 27.9 19 32C19 33.1 19.9 34 21 34H17Z" fill="#CBD5E1" />
      <g stroke="#94A3B8" stroke-width="3" stroke-linecap="round">
        <line x1="14" y1="41" x2="50" y2="41" />
        <line x1="18" y1="48" x2="46" y2="48" />
        <line x1="22" y1="55" x2="42" y2="55" />
      </g>
    </svg>`,

  rain: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 39H47C51.4 39 55 35.4 55 31C55 26.8 51.7 23.3 47.6 23C46.3 17.4 41.2 13 35 13C27.8 13 22 18.8 22 26C22 26.4 22 26.8 22.1 27.2C17.5 27.9 14 31.8 14 36.5C14 37.9 15.1 39 16.5 39H16Z" fill="#CBD5E1" />
      <g stroke="#38BDF8" stroke-width="3" stroke-linecap="round">
        <line x1="23" y1="44" x2="20" y2="53" />
        <line x1="33" y1="44" x2="30" y2="53" />
        <line x1="43" y1="44" x2="40" y2="53" />
      </g>
    </svg>`,

  snow: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 39H47C51.4 39 55 35.4 55 31C55 26.8 51.7 23.3 47.6 23C46.3 17.4 41.2 13 35 13C27.8 13 22 18.8 22 26C22 26.4 22 26.8 22.1 27.2C17.5 27.9 14 31.8 14 36.5C14 37.9 15.1 39 16.5 39H16Z" fill="#E2E8F0" />
      <g fill="#BAE6FD">
        <circle cx="23" cy="48" r="2.5" />
        <circle cx="33" cy="52" r="2.5" />
        <circle cx="43" cy="48" r="2.5" />
      </g>
    </svg>`,

  storm: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 38H47C51.4 38 55 34.4 55 30C55 25.8 51.7 22.3 47.6 22C46.3 16.4 41.2 12 35 12C27.8 12 22 17.8 22 25C22 25.4 22 25.8 22.1 26.2C17.5 26.9 14 30.8 14 35.5C14 36.9 15.1 38 16.5 38H16Z" fill="#94A3B8" />
      <path d="M35 38L27 49H34L31 58L42 45H35L38 38H35Z" fill="#FBBF24" />
    </svg>`,
};

/**
 * Maps Open-Meteo WMO Weather Interpretation Codes to human-readable labels,
 * SVG icons, and theme keys.
 */
function getWeatherMeta(code, isDay = 1) {
  const day = Boolean(isDay);

  const weatherMap = {
    0: {
      label: 'Clear Sky',
      icon: day ? SVG_ICONS.clearDay : SVG_ICONS.clearNight,
      theme: day ? 'theme-clear-day' : 'theme-clear-night',
    },
    1: {
      label: 'Mainly Clear',
      icon: day ? SVG_ICONS.partlyCloudyDay : SVG_ICONS.partlyCloudyNight,
      theme: day ? 'theme-clear-day' : 'theme-clear-night',
    },
    2: {
      label: 'Partly Cloudy',
      icon: day ? SVG_ICONS.partlyCloudyDay : SVG_ICONS.partlyCloudyNight,
      theme: day ? 'theme-clear-day' : 'theme-clear-night',
    },
    3: {
      label: 'Overcast',
      icon: SVG_ICONS.cloudy,
      theme: day ? 'theme-clear-day' : 'theme-clear-night',
    },
    45: { label: 'Foggy', icon: SVG_ICONS.fog, theme: 'theme-rain' },
    48: { label: 'Depositing Rime Fog', icon: SVG_ICONS.fog, theme: 'theme-rain' },
    51: { label: 'Light Drizzle', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    53: { label: 'Moderate Drizzle', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    55: { label: 'Dense Drizzle', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    56: { label: 'Freezing Drizzle', icon: SVG_ICONS.rain, theme: 'theme-snow' },
    57: { label: 'Dense Freezing Drizzle', icon: SVG_ICONS.rain, theme: 'theme-snow' },
    61: { label: 'Slight Rain', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    63: { label: 'Moderate Rain', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    65: { label: 'Heavy Rain', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    66: { label: 'Light Freezing Rain', icon: SVG_ICONS.rain, theme: 'theme-snow' },
    67: { label: 'Heavy Freezing Rain', icon: SVG_ICONS.rain, theme: 'theme-snow' },
    71: { label: 'Slight Snowfall', icon: SVG_ICONS.snow, theme: 'theme-snow' },
    73: { label: 'Moderate Snowfall', icon: SVG_ICONS.snow, theme: 'theme-snow' },
    75: { label: 'Heavy Snowfall', icon: SVG_ICONS.snow, theme: 'theme-snow' },
    77: { label: 'Snow Grains', icon: SVG_ICONS.snow, theme: 'theme-snow' },
    80: { label: 'Slight Rain Showers', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    81: { label: 'Moderate Rain Showers', icon: SVG_ICONS.rain, theme: 'theme-rain' },
    82: { label: 'Violent Rain Showers', icon: SVG_ICONS.rain, theme: 'theme-storm' },
    85: { label: 'Slight Snow Showers', icon: SVG_ICONS.snow, theme: 'theme-snow' },
    86: { label: 'Heavy Snow Showers', icon: SVG_ICONS.snow, theme: 'theme-snow' },
    95: { label: 'Thunderstorm', icon: SVG_ICONS.storm, theme: 'theme-storm' },
    96: { label: 'Thunderstorm & Hail', icon: SVG_ICONS.storm, theme: 'theme-storm' },
    99: { label: 'Severe Thunderstorm', icon: SVG_ICONS.storm, theme: 'theme-storm' },
  };

  return (
    weatherMap[code] || {
      label: 'Variable Conditions',
      icon: day ? SVG_ICONS.partlyCloudyDay : SVG_ICONS.partlyCloudyNight,
      theme: day ? 'theme-clear-day' : 'theme-clear-night',
    }
  );
}

/* ==========================================================================
   Helper Utilities
   ========================================================================== */

/**
 * Fetches JSON from a URL with timeout protection and HTTP status validation.
 */
async function fetchJsonWithTimeout(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status} (${response.statusText || 'Error'}).`);
    }

    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please check your internet connection and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Safely formats a numeric value or returns a fallback string.
 */
function formatNumber(value, decimals = 0, fallback = '--') {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return fallback;
  }
  return decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString();
}

/**
 * Converts wind azimuth degrees (0-360) into a 8-point compass direction.
 */
function getCompassDirection(degrees) {
  if (typeof degrees !== 'number' || Number.isNaN(degrees)) {
    return '--';
  }
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(((degrees % 360) / 45)) % 8;
  return `${directions[index]} (${Math.round(degrees)}°)`;
}

/**
 * Evaluates humidity percentage into a readable comfort note.
 */
function getHumidityComfortNote(humidity) {
  if (typeof humidity !== 'number') return 'Relative humidity';
  if (humidity < 30) return 'Dry air conditions';
  if (humidity <= 60) return 'Comfortable humidity level';
  if (humidity <= 75) return 'Moderately humid';
  return 'High moisture in the air';
}

/**
 * Evaluates UV index value into severity badge text and CSS class.
 */
function getUvClassification(uv) {
  if (typeof uv !== 'number' || Number.isNaN(uv)) {
    return { text: '--', className: 'status-badge--neutral', note: 'UV data unavailable' };
  }
  if (uv < 3) {
    return { text: 'Low', className: '', note: 'Minimal sun protection needed' };
  }
  if (uv < 6) {
    return { text: 'Moderate', className: 'status-badge--warn', note: 'Wear sunglasses & SPF outdoors' };
  }
  if (uv < 8) {
    return { text: 'High', className: 'status-badge--high', note: 'Seek shade during midday hours' };
  }
  return { text: 'Very High', className: 'status-badge--high', note: 'Extra sun protection essential' };
}

/**
 * Formats an ISO date/time string cleanly in the city's local timezone.
 */
function formatLocalDate(timezone) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone || undefined,
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
}

/**
 * Extracts HH:MM from an ISO timestamp string (e.g. "2026-12-12T07:54")
 * without shifting across browser timezones.
 */
function formatIsoTime(isoString) {
  if (typeof isoString !== 'string' || !isoString.includes('T')) {
    return '--:--';
  }
  return isoString.split('T')[1].slice(0, 5);
}

/**
 * Formats YYYY-MM-DD into short weekday and month/day for the 5-day outlook.
 */
function formatForecastDay(dateStr, index) {
  if (typeof dateStr !== 'string') {
    return { dayName: '--', dateLabel: '--' };
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));

  const dayName =
    index === 0
      ? 'Today'
      : new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(dateObj);

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dateObj);

  return { dayName, dateLabel };
}

/* ==========================================================================
   API Service Layer (Async / Await + Fetch API)
   ========================================================================== */

/**
 * Step 1: Resolve a city name into geographic coordinates via Open-Meteo Geocoding API.
 */
async function fetchCityCoordinates(cityName) {
  const url = `${API_ENDPOINTS.GEOCODING}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
  const data = await fetchJsonWithTimeout(url);

  // Validate nested results array
  if (!data || !Array.isArray(data.results) || data.results.length === 0) {
    throw new Error(`City "${cityName}" was not found. Please check the spelling and try another city.`);
  }

  const location = data.results[0];

  if (typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
    throw new Error(`Location coordinates for "${cityName}" are unavailable.`);
  }

  return {
    name: location.name || cityName,
    country: location.country || location.country_code || 'Unknown Country',
    region: location.admin1 || '',
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone || 'auto',
  };
}

/**
 * Step 2: Fetch real-time weather and daily highlights for the given coordinates.
 */
async function fetchWeatherByCoordinates(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_probability_max',
    ].join(','),
    timezone: 'auto',
    forecast_days: '5',
  });

  const url = `${API_ENDPOINTS.FORECAST}?${params.toString()}`;
  const data = await fetchJsonWithTimeout(url);

  if (!data || typeof data.current !== 'object' || data.current === null) {
    throw new Error('Weather data is currently unavailable from the API.');
  }

  return data;
}

/* ==========================================================================
   UI State & DOM Manipulation
   ========================================================================== */

function setLoadingState(isLoading, message = 'Fetching real-time weather data...') {
  appState.isFetching = isLoading;
  elements.loadingText.textContent = message;
  elements.loadingIndicator.classList.toggle('hidden', !isLoading);
  elements.dashboardContent.classList.toggle('is-loading', isLoading);

  elements.searchBtn.disabled = isLoading;
  elements.refreshBtn.disabled = isLoading;
  elements.refreshBtn.classList.toggle('is-spinning', isLoading);
}

function showError(message) {
  elements.errorMessage.textContent = message;
  elements.errorBanner.classList.remove('hidden');
}

function clearError() {
  elements.errorMessage.textContent = '';
  elements.errorBanner.classList.add('hidden');
}

function updateActiveCityChip(cityName) {
  const normalized = cityName.trim().toLowerCase();
  elements.cityChips.forEach((chip) => {
    const chipCity = (chip.dataset.city || '').toLowerCase();
    chip.classList.toggle('active', chipCity === normalized);
  });
}

function applyTheme(themeClass) {
  elements.body.classList.remove(
    'theme-default',
    'theme-clear-day',
    'theme-clear-night',
    'theme-rain',
    'theme-storm',
    'theme-snow'
  );
  elements.body.classList.add(themeClass || 'theme-default');
}

/**
 * Renders the 5-day daily outlook cards from nested `daily` arrays.
 */
function renderForecast(daily) {
  elements.forecastGrid.innerHTML = '';

  if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
    elements.forecastGrid.innerHTML =
      '<p class="section-subtitle">5-day forecast data is currently unavailable.</p>';
    return;
  }

  const fragment = document.createDocumentFragment();
  const daysCount = Math.min(5, daily.time.length);

  for (let i = 0; i < daysCount; i += 1) {
    const dateStr = daily.time[i];
    const code = Array.isArray(daily.weather_code) ? daily.weather_code[i] : 0;
    const maxTemp = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max[i] : null;
    const minTemp = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min[i] : null;

    const { dayName, dateLabel } = formatForecastDay(dateStr, i);
    const meta = getWeatherMeta(code, 1);

    const card = document.createElement('article');
    card.className = 'card forecast-card';
    card.innerHTML = `
      <div>
        <div class="forecast-day">${dayName}</div>
        <div class="forecast-date">${dateLabel}</div>
      </div>
      <div class="forecast-icon" aria-hidden="true">${meta.icon}</div>
      <div class="forecast-condition">${meta.label}</div>
      <div class="forecast-temps">
        <span class="forecast-high">${formatNumber(maxTemp)}°</span>
        <span class="forecast-low">${formatNumber(minTemp)}°</span>
      </div>
    `;

    fragment.appendChild(card);
  }

  elements.forecastGrid.appendChild(fragment);
}

/**
 * Updates all dashboard DOM sections with parsed location and weather JSON data.
 */
function renderDashboard(location, weatherData) {
  const current = weatherData.current || {};
  const currentUnits = weatherData.current_units || {};
  const daily = weatherData.daily || {};

  // Extract daily values for today (index 0) safely
  const todayMax = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max[0] : null;
  const todayMin = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min[0] : null;
  const todayUv = Array.isArray(daily.uv_index_max) ? daily.uv_index_max[0] : null;
  const todaySunrise = Array.isArray(daily.sunrise) ? daily.sunrise[0] : null;
  const todaySunset = Array.isArray(daily.sunset) ? daily.sunset[0] : null;
  const todayPrecipProb = Array.isArray(daily.precipitation_probability_max)
    ? daily.precipitation_probability_max[0]
    : null;

  const weatherMeta = getWeatherMeta(current.weather_code, current.is_day);
  applyTheme(weatherMeta.theme);

  // Location & Hero Card
  const latDir = location.latitude >= 0 ? 'N' : 'S';
  const lonDir = location.longitude >= 0 ? 'E' : 'W';
  elements.locationCoords.textContent = `${Math.abs(location.latitude).toFixed(2)}° ${latDir}, ${Math.abs(location.longitude).toFixed(2)}° ${lonDir}`;

  elements.cityName.textContent = location.name;
  elements.countryName.textContent =
    location.region && location.region !== location.name
      ? `${location.region}, ${location.country}`
      : location.country;

  elements.currentDate.textContent = formatLocalDate(weatherData.timezone || location.timezone);
  elements.weatherIconContainer.innerHTML = weatherMeta.icon;
  elements.weatherCondition.textContent = weatherMeta.label;

  const tempUnit = currentUnits.temperature_2m || '°C';
  elements.currentTemp.textContent = formatNumber(current.temperature_2m);
  elements.tempUnit.textContent = tempUnit;
  elements.heroFeelsLike.textContent = `${formatNumber(current.apparent_temperature)}${tempUnit}`;
  elements.heroHighLow.textContent = `${formatNumber(todayMax)}° / ${formatNumber(todayMin)}°`;

  // Primary Weather Metric Cards
  elements.humidityValue.textContent = formatNumber(current.relative_humidity_2m);
  elements.humidityNote.textContent = getHumidityComfortNote(current.relative_humidity_2m);

  elements.windValue.textContent = formatNumber(current.wind_speed_10m, 1);
  elements.windDirection.textContent = `Direction: ${getCompassDirection(current.wind_direction_10m)}`;

  elements.feelsLikeValue.textContent = formatNumber(current.apparent_temperature);
  if (
    typeof current.apparent_temperature === 'number' &&
    typeof current.temperature_2m === 'number'
  ) {
    const diff = Math.round(current.apparent_temperature - current.temperature_2m);
    if (diff === 0) {
      elements.feelsLikeNote.textContent = 'Matches actual air temperature';
    } else if (diff > 0) {
      elements.feelsLikeNote.textContent = `Feels ${diff}°C warmer than actual`;
    } else {
      elements.feelsLikeNote.textContent = `Feels ${Math.abs(diff)}°C cooler due to wind/humidity`;
    }
  } else {
    elements.feelsLikeNote.textContent = 'Apparent temperature';
  }

  elements.tempMaxValue.textContent = `${formatNumber(todayMax)}${tempUnit}`;
  elements.tempMinValue.textContent = `${formatNumber(todayMin)}${tempUnit}`;
  if (typeof todayMax === 'number' && typeof todayMin === 'number') {
    const spread = Math.round(todayMax - todayMin);
    elements.tempRangeNote.textContent = `${spread}°C daily temperature swing`;
  } else {
    elements.tempRangeNote.textContent = "Today's temperature range";
  }

  // Highlights Section
  const uvInfo = getUvClassification(todayUv);
  elements.uvValue.textContent = formatNumber(todayUv, 1);
  elements.uvBadge.textContent = uvInfo.text;
  elements.uvBadge.className = `status-badge ${uvInfo.className}`.trim();
  elements.uvNote.textContent = uvInfo.note;

  elements.sunriseValue.textContent = formatIsoTime(todaySunrise);
  elements.sunsetValue.textContent = formatIsoTime(todaySunset);

  const precipAmount = formatNumber(current.precipitation, 1, '0.0');
  elements.precipValue.textContent = `${precipAmount} mm`;
  elements.precipProbBadge.textContent =
    typeof todayPrecipProb === 'number' ? `${Math.round(todayPrecipProb)}% chance` : '--% chance';
  elements.precipNote.textContent =
    typeof current.precipitation === 'number' && current.precipitation > 0
      ? 'Active precipitation recorded'
      : 'No active rainfall right now';

  elements.pressureValue.textContent = `${formatNumber(current.surface_pressure)} hPa`;
  elements.cloudCoverBadge.textContent =
    typeof current.cloud_cover === 'number' ? `${Math.round(current.cloud_cover)}% clouds` : '--% clouds';

  elements.highlightSummary.textContent = `${weatherMeta.label} in ${location.name} · Wind ${formatNumber(current.wind_speed_10m, 1)} km/h · Humidity ${formatNumber(current.relative_humidity_2m)}%`;

  // 5-Day Forecast
  renderForecast(daily);

  // Last Updated Timestamp
  elements.lastUpdated.textContent = `Last updated: ${new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })}`;
}

/* ==========================================================================
   Orchestration & Event Handlers
   ========================================================================== */

/**
 * Loads weather for a given city name by chaining Geocoding -> Forecast API.
 */
async function loadWeatherForCity(rawCityName) {
  const city = rawCityName.trim();

  if (!city) {
    showError('Please enter a city name before searching.');
    elements.cityInput.focus();
    return;
  }

  if (appState.isFetching) {
    return;
  }

  clearError();
  setLoadingState(true, `Searching weather for "${city}"...`);

  try {
    const location = await fetchCityCoordinates(city);
    setLoadingState(true, `Loading forecast for ${location.name}, ${location.country}...`);

    const weatherData = await fetchWeatherByCoordinates(location.latitude, location.longitude);

    appState.currentCityQuery = location.name;
    appState.activeLocation = location;

    renderDashboard(location, weatherData);
    updateActiveCityChip(location.name);
  } catch (error) {
    const friendlyMessage =
      error instanceof TypeError
        ? 'Network error: Unable to reach the weather service. Please check your connection.'
        : error.message || 'An unexpected error occurred while fetching weather data.';
    showError(friendlyMessage);
  } finally {
    setLoadingState(false);
  }
}

/**
 * Refreshes weather data for the currently displayed city without needing to re-geocode if coordinates exist.
 */
async function refreshCurrentWeather() {
  if (appState.isFetching) {
    return;
  }

  if (!appState.activeLocation) {
    await loadWeatherForCity(appState.currentCityQuery || DEFAULT_CITY);
    return;
  }

  clearError();
  setLoadingState(true, `Refreshing weather for ${appState.activeLocation.name}...`);

  try {
    const weatherData = await fetchWeatherByCoordinates(
      appState.activeLocation.latitude,
      appState.activeLocation.longitude
    );
    renderDashboard(appState.activeLocation, weatherData);
  } catch (error) {
    const friendlyMessage =
      error instanceof TypeError
        ? 'Network error: Unable to refresh weather data. Please check your connection.'
        : error.message || 'Unable to refresh weather data.';
    showError(friendlyMessage);
  } finally {
    setLoadingState(false);
  }
}

/* Event Listeners */
elements.searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadWeatherForCity(elements.cityInput.value);
});

elements.refreshBtn.addEventListener('click', () => {
  refreshCurrentWeather();
});

elements.dismissErrorBtn.addEventListener('click', () => {
  clearError();
});

elements.cityChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const selectedCity = chip.dataset.city;
    if (selectedCity) {
      elements.cityInput.value = selectedCity;
      loadWeatherForCity(selectedCity);
    }
  });
});

/* Initial Default City Load */
document.addEventListener('DOMContentLoaded', () => {
  loadWeatherForCity(DEFAULT_CITY);
});
