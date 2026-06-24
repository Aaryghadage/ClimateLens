const elements = {
    themeToggle: document.getElementById('theme-toggle'),
    iconSun: document.querySelector('.icon-sun'),
    iconMoon: document.querySelector('.icon-moon'),
    cityInput: document.getElementById('city-input'),
    searchBtn: document.getElementById('search-btn'),
    locationBtn: document.getElementById('location-btn'),
    errorMsg: document.getElementById('error-message'),
    historyList: document.getElementById('history-list'),
    favoritesList: document.getElementById('favorites-list'),
    weatherContent: document.getElementById('weather-content'),
    loadingOverlay: document.getElementById('loading'),
    suggestionsBox: document.getElementById('suggestions-box'),
    downloadPdfBtn: document.getElementById('download-pdf-btn'),
    alertsPanelCard: document.getElementById('alerts-panel-card'),
    alertsList: document.getElementById('alerts-list'),
    timelineContainer: document.getElementById('timeline-container'),
    
    // UI Elements
    locationName: document.getElementById('location-name'),
    favoriteBtn: document.getElementById('favorite-btn'),
    compareBtn: document.getElementById('compare-btn'),
    lottieContainer: document.getElementById('current-lottie'),
    currentTemp: document.getElementById('current-temp'),
    currentCondition: document.getElementById('current-condition'),
    currentFeelsLike: document.getElementById('current-feels-like'),
    currentHumidity: document.getElementById('current-humidity'),
    currentWind: document.getElementById('current-wind'),
    currentTimeDisplay: document.getElementById('current-time-display'),
    currentVisibility: document.getElementById('current-visibility'),
    currentUv: document.getElementById('current-uv'),
    currentAqi: document.getElementById('current-aqi'),
    currentSunrise: document.getElementById('current-sunrise'),
    currentSunset: document.getElementById('current-sunset'),
    
    // Stats & Progress
    statHigh: document.getElementById('stat-high'),
    statLow: document.getElementById('stat-low'),
    statHumidity: document.getElementById('stat-humidity'),
    sunProgress: document.getElementById('sun-progress'),
    sunIndicator: document.getElementById('sun-indicator'),
    alertsBanner: document.getElementById('weather-alerts'),
    alertText: document.getElementById('alert-text'),
    
    weeklyContainer: document.getElementById('weekly-container')
};

let map = null;
let marker = null;
let hourlyChartInstance = null;
let currentLottieAnim = null;
let currentCityData = null; // Store current city for favorites
let suggestionTimeout = null;

const LOTTIE_URLS = {
    clear: 'https://assets1.lottiefiles.com/packages/lf20_xlky4sqw.json',
    cloudy: 'https://assets1.lottiefiles.com/packages/lf20_kqqmwcct.json',
    rain: 'https://assets1.lottiefiles.com/packages/lf20_rp2kcw3a.json',
    snow: 'https://assets1.lottiefiles.com/packages/lf20_rhbjwnv2.json',
    thunder: 'https://assets1.lottiefiles.com/packages/lf20_tuxznsx0.json'
};

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadLists();
    
    elements.searchBtn.addEventListener('click', () => handleSearch(elements.cityInput.value));
    elements.cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch(elements.cityInput.value);
    });
    
    elements.locationBtn.addEventListener('click', useGeolocation);
    elements.themeToggle.addEventListener('click', toggleTheme);
    elements.favoriteBtn.addEventListener('click', toggleFavorite);
    elements.downloadPdfBtn.addEventListener('click', downloadPDF);

    elements.cityInput.addEventListener('input', handleInput);
    document.addEventListener('click', (e) => {
        if (!elements.cityInput.contains(e.target) && !elements.suggestionsBox.contains(e.target)) {
            elements.suggestionsBox.classList.add('hidden');
        }
    });
});

// --- STATE MANAGEMENT ---
function initTheme() {
    if (localStorage.getItem('theme') === 'light') toggleTheme(false);
}

function toggleTheme(save = true) {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    elements.iconSun.style.display = isLight ? 'none' : 'inline';
    elements.iconMoon.style.display = isLight ? 'inline' : 'none';
    if (save) localStorage.setItem('theme', isLight ? 'light' : 'dark');
}

function loadLists() {
    renderHistory();
    renderFavorites();
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem('weatherHistory') || '[]');
    elements.historyList.innerHTML = history.map(city => `
        <li>
            <span onclick="handleSearch('${city}')" style="flex: 1;">${city}</span>
            <button onclick="removeHistoryItem(event, '${city}')" class="remove-history-btn" title="Remove">✖</button>
        </li>
    `).join('');
}

function removeHistoryItem(event, city) {
    event.stopPropagation();
    let history = JSON.parse(localStorage.getItem('weatherHistory') || '[]');
    history = history.filter(c => c !== city);
    localStorage.setItem('weatherHistory', JSON.stringify(history));
    renderHistory();
}

function renderFavorites() {
    const faves = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
    elements.favoritesList.innerHTML = faves.map(city => `<li onclick="handleSearch('${city}')">⭐ ${city}</li>`).join('');
    
    if(currentCityData) {
        elements.favoriteBtn.textContent = faves.includes(currentCityData.name) ? '★' : '☆';
    }
}

function toggleFavorite() {
    if(!currentCityData) return;
    let faves = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
    if (faves.includes(currentCityData.name)) {
        faves = faves.filter(c => c !== currentCityData.name);
    } else {
        faves.push(currentCityData.name);
    }
    localStorage.setItem('weatherFavorites', JSON.stringify(faves));
    renderFavorites();
}

// --- CORE LOGIC ---
async function handleSearch(query) {
    if (!query) return;
    elements.suggestionsBox.classList.add('hidden');
    try {
        showLoading(true);
        // Geocoding
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`);
        const geoData = await geoRes.json();
        
        if (!geoData.results?.length) throw new Error('City Not Found');
        
        const loc = geoData.results[0];
        await fetchAndDisplayWeather(loc.latitude, loc.longitude, `${loc.name}, ${loc.country}`, loc.name);
        
        // Update history
        let history = JSON.parse(localStorage.getItem('weatherHistory') || '[]');
        history = [loc.name, ...history.filter(c => c.toLowerCase() !== loc.name.toLowerCase())].slice(0, 5);
        localStorage.setItem('weatherHistory', JSON.stringify(history));
        renderHistory();
    } catch (e) {
        showError();
    } finally {
        showLoading(false);
    }
}

// --- AUTOCOMPLETE SUGGESTIONS ---
async function handleInput(e) {
    const query = e.target.value.trim();
    if (!query) {
        elements.suggestionsBox.classList.add('hidden');
        return;
    }
    
    clearTimeout(suggestionTimeout);
    suggestionTimeout = setTimeout(async () => {
        try {
            const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5`);
            const data = await res.json();
            if (data.results && data.results.length > 0) {
                renderSuggestions(data.results);
            } else {
                elements.suggestionsBox.classList.add('hidden');
            }
        } catch(err) {
            console.error(err);
        }
    }, 300);
}

function renderSuggestions(results) {
    elements.suggestionsBox.innerHTML = '';
    elements.suggestionsBox.classList.remove('hidden');
    
    const unique = [];
    const seen = new Set();
    for (const r of results) {
        const key = `${r.name}, ${r.admin1 || ''}, ${r.country}`;
        if(!seen.has(key)) {
            seen.add(key);
            unique.push(r);
        }
    }

    unique.forEach(loc => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.textContent = `${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}, ${loc.country}`;
        div.addEventListener('click', () => {
            elements.cityInput.value = loc.name;
            elements.suggestionsBox.classList.add('hidden');
            handleSearch(loc.name);
        });
        elements.suggestionsBox.appendChild(div);
    });
}

function useGeolocation() {
    if (!navigator.geolocation) return alert('Geolocation not supported');
    showLoading(true);
    navigator.geolocation.getCurrentPosition(async pos => {
        const { latitude, longitude } = pos.coords;
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
            const data = await res.json();
            const city = data.address.city || data.address.town || data.address.village || 'Current Location';
            await fetchAndDisplayWeather(latitude, longitude, city, city);
        } catch(e) {
            await fetchAndDisplayWeather(latitude, longitude, 'Current Location', 'Current Location');
        } finally {
            showLoading(false);
        }
    }, () => {
        showLoading(false);
        alert('Location access denied.');
    });
}

function showLoading(show) {
    elements.loadingOverlay.classList.toggle('hidden', !show);
    if(show) {
        elements.weatherContent.classList.add('hidden');
        elements.errorMsg.classList.add('hidden');
    }
}
function showError() { elements.errorMsg.classList.remove('hidden'); }

async function fetchAndDisplayWeather(lat, lon, fullName, shortName) {
    // Weather API
    const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure,visibility,uv_index&hourly=temperature_2m,precipitation,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`;
    // AQI API
    const aUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=european_aqi`;
    
    const [wRes, aRes] = await Promise.all([fetch(wUrl), fetch(aUrl)]);
    const wData = await wRes.json();
    const aData = await aRes.json();
    
    currentCityData = { name: shortName, lat, lon, wData, fullName };
    updateDOM(fullName, wData, aData, lat, lon);
}

function updateDOM(locationName, data, aqiData, lat, lon) {
    elements.weatherContent.classList.remove('hidden');
    elements.locationName.textContent = locationName;
    renderFavorites(); // Update star status
    
    const cur = data.current;
    const daily = data.daily;
    const wInfo = getWeatherInfo(cur.weather_code, cur.is_day);
    
    // Text stats
    elements.currentTemp.textContent = `${Math.round(cur.temperature_2m)}°C`;
    elements.currentFeelsLike.textContent = `${Math.round(cur.apparent_temperature)}°C`;
    elements.currentCondition.textContent = wInfo.condition;
    elements.currentHumidity.textContent = `${cur.relative_humidity_2m}%`;
    elements.currentWind.textContent = `${cur.wind_speed_10m} km/h`;
    elements.currentVisibility.textContent = `${(cur.visibility / 1000).toFixed(1)} km`;
    elements.currentUv.textContent = cur.uv_index;
    elements.currentAqi.textContent = aqiData.current?.european_aqi || '--';
    
    // Sun
    const sr = new Date(daily.sunrise[0]);
    const ss = new Date(daily.sunset[0]);
    const localNow = new Date(cur.time);
    elements.currentSunrise.textContent = sr.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    elements.currentSunset.textContent = ss.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    updateSunProgress(sr, ss, localNow, cur.is_day);
    
    // Dashboard Stats
    elements.statHigh.textContent = `${Math.round(daily.temperature_2m_max[0])}°C`;
    elements.statLow.textContent = `${Math.round(daily.temperature_2m_min[0])}°C`;
    elements.statHumidity.textContent = cur.relative_humidity_2m > 60 ? 'High 💧' : 'Normal 👍';

    // Alerts
    checkAlerts(cur);

    // Visuals
    updateBackground(wInfo.bgClass);
    loadLottie(wInfo.lottieKey);
    generateDetailedAlerts(data.hourly);
    renderTimeline(data.hourly);
    populatePDFTemplate(locationName, cur, aqiData, daily, wInfo.condition);
    updateHourlyChart(data.hourly.time.slice(0,24), data.hourly.temperature_2m.slice(0,24));
    updateWeeklyGraph(daily);
    updateMap(lat, lon);
}

// --- UTILS ---
function getWeatherInfo(code, isDay=1) {
    let info = { condition: 'Clear', bgClass: isDay ? 'weather-sunny' : 'weather-night', lottieKey: 'clear' };
    if (code >= 1 && code <= 3) info = { condition: 'Cloudy', bgClass: 'weather-cloudy', lottieKey: 'cloudy' };
    if (code == 45 || code == 48) info = { condition: 'Fog', bgClass: 'weather-cloudy', lottieKey: 'cloudy' };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) info = { condition: 'Rain', bgClass: 'weather-rain', lottieKey: 'rain' };
    if (code >= 71 && code <= 77) info = { condition: 'Snow', bgClass: 'weather-cloudy', lottieKey: 'snow' };
    if (code >= 95) info = { condition: 'Thunderstorm', bgClass: 'weather-rain', lottieKey: 'thunder' };
    if(!isDay && info.bgClass === 'weather-sunny') info.bgClass = 'weather-night';
    return info;
}

function updateBackground(bgClass) {
    document.body.className = document.body.className.replace(/weather-\w+/g, '');
    document.body.classList.add(bgClass);
}

function loadLottie(key) {
    elements.lottieContainer.innerHTML = '';
    if(currentLottieAnim) currentLottieAnim.destroy();
    try {
        currentLottieAnim = lottie.loadAnimation({
            container: elements.lottieContainer,
            renderer: 'svg', loop: true, autoplay: true,
            path: LOTTIE_URLS[key]
        });
    } catch(e) {
        elements.lottieContainer.textContent = '☁️'; // Fallback
    }
}

function updateSunProgress(sunrise, sunset, localNow, isDay) {
    const total = sunset - sunrise;
    const current = localNow - sunrise;
    let percent = (current / total) * 100;
    percent = Math.max(0, Math.min(100, percent));
    elements.sunProgress.style.width = `${percent}%`;
    elements.sunIndicator.style.left = `${percent}%`;
    
    // Update exact current time
    elements.currentTimeDisplay.textContent = localNow.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const iconSymbol = document.getElementById('sun-icon-symbol');
    if (iconSymbol) {
        iconSymbol.textContent = isDay ? '☀️' : '🌙';
    }
}

function checkAlerts(current) {
    elements.alertsBanner.classList.add('hidden');
    if(current.wind_speed_10m > 40) {
        elements.alertText.textContent = "High Wind Warning: Expect strong gusts.";
        elements.alertsBanner.classList.remove('hidden');
    } else if (current.precipitation > 10) {
        elements.alertText.textContent = "Heavy Rain Warning: Take precautions.";
        elements.alertsBanner.classList.remove('hidden');
    } else if (current.temperature_2m > 40) {
        elements.alertText.textContent = "Extreme Heat Warning: Stay hydrated.";
        elements.alertsBanner.classList.remove('hidden');
    }
}

// --- CHARTS & GRAPHS ---
function updateHourlyChart(times, temps) {
    const ctx = document.getElementById('hourlyChart').getContext('2d');
    if (hourlyChartInstance) hourlyChartInstance.destroy();
    
    const labels = times.map(t => new Date(t).toLocaleTimeString([], {hour: 'numeric'}));
    const isLight = document.body.classList.contains('light-mode');
    const color = isLight ? '#2563EB' : '#F59E0B';
    const gridColor = isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';

    hourlyChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Temperature (°C)',
                data: temps,
                borderColor: color,
                backgroundColor: color + '33',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: gridColor }, ticks: { color: isLight ? '#000' : '#fff' } },
                y: { grid: { color: gridColor }, ticks: { color: isLight ? '#000' : '#fff' } }
            }
        }
    });
}

function updateWeeklyGraph(daily) {
    elements.weeklyContainer.innerHTML = '';
    const maxTempAll = Math.max(...daily.temperature_2m_max.slice(1, 8));
    
    for (let i = 1; i < 7; i++) {
        if (!daily.time[i]) break;
        const dName = new Date(daily.time[i]).toLocaleDateString('en-US', { weekday: 'short' });
        const tMax = Math.round(daily.temperature_2m_max[i]);
        const width = (tMax / maxTempAll) * 100;
        
        elements.weeklyContainer.innerHTML += `
            <div class="weekly-row">
                <div class="weekly-day">${dName}</div>
                <div class="weekly-bar-container">
                    <div class="weekly-bar" style="width: ${width}%"></div>
                </div>
                <div class="weekly-temp">${tMax}°</div>
            </div>
        `;
    }
}

function updateMap(lat, lon) {
    if (!map) {
        map = L.map('map').setView([lat, lon], 10);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
        marker = L.marker([lat, lon]).addTo(map);
    } else {
        map.setView([lat, lon], 10);
        marker.setLatLng([lat, lon]);
    }
    setTimeout(() => {
        map.invalidateSize();
    }, 100);
}



// --- PHASE 7 ENHANCEMENTS ---
function generateDetailedAlerts(hourly) {
    elements.alertsPanelCard.classList.add('hidden');
    elements.alertsList.innerHTML = '';
    
    let hasAlert = false;
    let rainAlerts = [];
    let windAlerts = [];
    
    for (let i = 0; i < 48; i++) {
        if (!hourly.time[i]) break;
        const precip = hourly.precipitation[i];
        const wind = hourly.wind_speed_10m[i];
        const time = new Date(hourly.time[i]).toLocaleTimeString([], { hour: 'numeric' });
        const date = new Date(hourly.time[i]).getDate() === new Date().getDate() ? 'Today' : 'Tomorrow';
        
        if (precip > 5) rainAlerts.push(`${date} ${time}`);
        if (wind > 40) windAlerts.push(`${date} ${time}`);
    }
    
    if (rainAlerts.length > 0) {
        hasAlert = true;
        elements.alertsList.innerHTML += `<div class="alert-item">🌧️ Heavy Rain Expected around ${rainAlerts[0]}</div>`;
    }
    if (windAlerts.length > 0) {
        hasAlert = true;
        elements.alertsList.innerHTML += `<div class="alert-item">💨 Strong Winds Expected around ${windAlerts[0]}</div>`;
    }
    
    if (hasAlert) elements.alertsPanelCard.classList.remove('hidden');
}

function renderTimeline(hourly) {
    elements.timelineContainer.innerHTML = '';
    for (let i = 0; i < 24; i += 3) {
        if (!hourly.time[i]) break;
        const time = new Date(hourly.time[i]).toLocaleTimeString([], { hour: 'numeric' });
        const temp = Math.round(hourly.temperature_2m[i]);
        const info = getWeatherInfo(hourly.weather_code[i], 1); 
        
        elements.timelineContainer.innerHTML += `
            <div class="timeline-item">
                <span style="font-size: 0.85rem; opacity: 0.8">${time}</span>
                <span style="font-size: 1.5rem">${info.condition === 'Clear' ? '☀️' : (info.condition === 'Rain' || info.condition === 'Thunderstorm' ? '🌧️' : '☁️')}</span>
                <span style="font-weight: 600">${temp}°</span>
            </div>
        `;
    }
}

function populatePDFTemplate(location, cur, aqi, daily, condition) {
    document.getElementById('pdf-location').textContent = location;
    document.getElementById('pdf-temp').textContent = `${Math.round(cur.temperature_2m)}°C`;
    document.getElementById('pdf-cond').textContent = condition;
    document.getElementById('pdf-hum').textContent = `${cur.relative_humidity_2m}%`;
    document.getElementById('pdf-aqi').textContent = aqi.current?.european_aqi || '--';
    
    const list = document.getElementById('pdf-forecast-list');
    list.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
        if (!daily.time[i]) break;
        const dName = new Date(daily.time[i]).toLocaleDateString('en-US', { weekday: 'short' });
        const tMax = Math.round(daily.temperature_2m_max[i]);
        list.innerHTML += `<li>${dName}: ${tMax}°C</li>`;
    }
}

function downloadPDF() {
    const element = document.getElementById('pdf-template');
    element.style.display = 'block'; 
    
    const opt = {
        margin: 1,
        filename: 'Weather_Report.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    
    html2pdf().set(opt).from(element).save().then(() => {
        element.style.display = 'none';
    });
}
