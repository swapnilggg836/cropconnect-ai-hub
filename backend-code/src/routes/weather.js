// Weather API Routes — Uses Open-Meteo (FREE, no API key needed)
const express = require('express');
const router = express.Router();

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// WMO Weather Code → condition mapping
function wmoToCondition(code) {
    if (code <= 1) return { type: 'sunny', label: 'Clear Sky', icon: '☀️' };
    if (code <= 3) return { type: 'cloudy', label: 'Partly Cloudy', icon: '⛅' };
    if (code <= 48) return { type: 'cloudy', label: 'Foggy', icon: '🌫️' };
    if (code <= 57) return { type: 'rainy', label: 'Drizzle', icon: '🌦️' };
    if (code <= 67) return { type: 'rainy', label: 'Rain', icon: '🌧️' };
    if (code <= 77) return { type: 'snowy', label: 'Snow', icon: '❄️' };
    if (code <= 82) return { type: 'rainy', label: 'Heavy Rain', icon: '🌧️' };
    if (code <= 86) return { type: 'snowy', label: 'Heavy Snow', icon: '🌨️' };
    if (code <= 99) return { type: 'rainy', label: 'Thunderstorm', icon: '⛈️' };
    return { type: 'cloudy', label: 'Unknown', icon: '🌤️' };
}

// Geocode location name to lat/lon using Open-Meteo Geocoding API
async function geocode(locationName) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(locationName)}&count=1&language=en&format=json`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.results && data.results.length > 0) {
        return {
            lat: data.results[0].latitude,
            lon: data.results[0].longitude,
            city: data.results[0].name,
            country: data.results[0].country_code || 'IN',
            admin: data.results[0].admin1 || ''
        };
    }
    return null;
}

/**
 * GET /api/weather/current?lat=&lon=&location=
 */
router.get('/current', async (req, res) => {
    try {
        let { lat, lon, location } = req.query;

        // Geocode if only location name provided
        if (!lat || !lon) {
            const loc = location || 'Delhi';
            const geo = await geocode(loc);
            if (!geo) return res.status(404).json({ success: false, message: `Location "${loc}" not found` });
            lat = geo.lat;
            lon = geo.lon;
            location = geo.city;
        }

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,precipitation,cloud_cover&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            return res.status(400).json({ success: false, message: data.reason || 'Weather fetch failed' });
        }

        const c = data.current;
        const d = data.daily;
        const cond = wmoToCondition(c.weather_code);

        const current = {
            temperature: Math.round(c.temperature_2m),
            feelsLike: Math.round(c.apparent_temperature),
            tempMin: d ? Math.round(d.temperature_2m_min[0]) : null,
            tempMax: d ? Math.round(d.temperature_2m_max[0]) : null,
            humidity: c.relative_humidity_2m,
            condition: cond.label,
            conditionType: cond.type,
            description: cond.label,
            windSpeed: Math.round(c.wind_speed_10m),
            windDeg: c.wind_direction_10m,
            pressure: Math.round(c.surface_pressure),
            visibility: null,
            clouds: c.cloud_cover,
            rainfall: c.precipitation || 0,
            uvIndex: null,
            sunrise: d?.sunrise?.[0] ? new Date(d.sunrise[0]).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) : null,
            sunset: d?.sunset?.[0] ? new Date(d.sunset[0]).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) : null,
            city: location || 'Unknown',
            country: 'IN'
        };

        res.json({ success: true, current });

    } catch (error) {
        console.error('Weather API error:', error.message);
        res.status(500).json({ success: false, message: 'Failed to fetch weather: ' + error.message });
    }
});

/**
 * GET /api/weather/forecast?lat=&lon=&location=&days=7
 */
router.get('/forecast', async (req, res) => {
    try {
        let { lat, lon, location, days = 7 } = req.query;
        let cityName = location || 'Delhi';

        if (!lat || !lon) {
            const geo = await geocode(cityName);
            if (!geo) return res.status(404).json({ success: false, message: `Location "${cityName}" not found` });
            lat = geo.lat;
            lon = geo.lon;
            cityName = geo.city;
        }

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean&timezone=auto&forecast_days=${Math.min(Number(days), 7)}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            return res.status(400).json({ success: false, message: data.reason || 'Forecast fetch failed' });
        }

        const d = data.daily;
        const forecast = d.time.map((dateStr, i) => {
            const date = new Date(dateStr);
            const cond = wmoToCondition(d.weather_code[i]);
            return {
                day: DAY_NAMES[date.getDay()],
                date: dateStr,
                temp: Math.round((d.temperature_2m_max[i] + d.temperature_2m_min[i]) / 2),
                tempMin: Math.round(d.temperature_2m_min[i]),
                tempMax: Math.round(d.temperature_2m_max[i]),
                humidity: d.relative_humidity_2m_mean?.[i] || 0,
                condition: cond.type,
                conditionLabel: cond.label,
                rainfall: d.precipitation_probability_max?.[i] || 0,
                rainMm: d.precipitation_sum?.[i] || 0,
                windSpeed: Math.round(d.wind_speed_10m_max?.[i] || 0)
            };
        });

        res.json({ success: true, forecast, city: cityName, country: 'IN' });

    } catch (error) {
        console.error('Forecast API error:', error.message);
        res.status(500).json({ success: false, message: 'Failed to fetch forecast: ' + error.message });
    }
});

/**
 * GET /api/weather/advisory?location=&crop=
 */
router.get('/advisory', async (req, res) => {
    try {
        let { location, crop, lat, lon } = req.query;
        const locName = location || 'Delhi';

        if (!lat || !lon) {
            const geo = await geocode(locName);
            if (!geo) return res.status(404).json({ success: false, message: `Location not found` });
            lat = geo.lat;
            lon = geo.lon;
        }

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation&timezone=auto`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            return res.status(400).json({ success: false, message: data.reason || 'Advisory fetch failed' });
        }

        const temp = data.current.temperature_2m;
        const humidity = data.current.relative_humidity_2m;
        const weatherCode = data.current.weather_code;
        const windSpeed = data.current.wind_speed_10m;
        const precipitation = data.current.precipitation;
        const cond = wmoToCondition(weatherCode);

        const advisories = [];

        // Temperature-based
        if (temp > 40) {
            advisories.push({ type: 'warning', icon: '🌡️', message: `High temperature (${Math.round(temp)}°C). Irrigate crops in early morning or late evening. Provide shade for nurseries.` });
        } else if (temp > 35) {
            advisories.push({ type: 'caution', icon: '☀️', message: `Warm day (${Math.round(temp)}°C). Ensure adequate irrigation. Avoid spraying chemicals during peak afternoon hours.` });
        } else if (temp < 5) {
            advisories.push({ type: 'warning', icon: '❄️', message: `Frost risk (${Math.round(temp)}°C). Cover sensitive crops. Light irrigation in evening can protect against frost.` });
        } else if (temp < 15) {
            advisories.push({ type: 'info', icon: '🌡️', message: `Cool weather (${Math.round(temp)}°C). Good for wheat and mustard growth. Monitor for fungal diseases.` });
        } else {
            advisories.push({ type: 'good', icon: '✅', message: `Favorable temperature (${Math.round(temp)}°C) for most crops.` });
        }

        // Rain-based
        if (cond.type === 'rainy' || precipitation > 0) {
            advisories.push({ type: 'warning', icon: '🌧️', message: 'Rain expected. Do NOT spray pesticides/fertilizers today. Ensure proper drainage in fields.' });
        }

        // Humidity-based
        if (humidity > 85) {
            advisories.push({ type: 'caution', icon: '💧', message: `High humidity (${humidity}%). Risk of fungal diseases. Apply fungicide if leaf wetness persists.` });
        } else if (humidity < 30) {
            advisories.push({ type: 'info', icon: '🏜️', message: `Low humidity (${humidity}%). Increase irrigation frequency. Mulching helps retain soil moisture.` });
        }

        // Wind-based
        if (windSpeed > 40) {
            advisories.push({ type: 'warning', icon: '💨', message: `Strong winds (${Math.round(windSpeed)} km/h). Do not spray. Support tall crops and protect polytunnels.` });
        } else if (windSpeed > 20) {
            advisories.push({ type: 'caution', icon: '🌬️', message: `Moderate winds (${Math.round(windSpeed)} km/h). Avoid spraying fine-mist applications.` });
        }

        // Crop-specific
        if (crop) {
            const cl = crop.toLowerCase();
            if ((cl.includes('wheat') || cl.includes('गेहूं')) && temp > 30) {
                advisories.push({ type: 'warning', icon: '🌾', message: 'High temperature can affect wheat grain filling. Ensure irrigation every 15-20 days.' });
            }
            if ((cl.includes('rice') || cl.includes('चावल')) && humidity > 80) {
                advisories.push({ type: 'caution', icon: '🍚', message: 'High humidity favors rice blast. Monitor closely.' });
            }
            if ((cl.includes('cotton') || cl.includes('कपास')) && cond.type === 'rainy') {
                advisories.push({ type: 'info', icon: '🧵', message: 'Rain during cotton bolling stage can cause fiber damage.' });
            }
        }

        if (advisories.length === 0 || advisories.every(a => a.type === 'good')) {
            advisories.push({ type: 'good', icon: '🌱', message: 'Weather conditions are favorable. Good day for field operations, spraying, and sowing.' });
        }

        res.json({
            success: true,
            advisories,
            weather: {
                temperature: Math.round(temp),
                humidity,
                condition: cond.label,
                windSpeed: Math.round(windSpeed),
                city: locName
            }
        });

    } catch (error) {
        console.error('Advisory API error:', error.message);
        res.status(500).json({ success: false, message: 'Failed to generate advisory' });
    }
});

module.exports = router;
