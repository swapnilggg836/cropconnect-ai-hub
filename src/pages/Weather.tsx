import React, { useState, useEffect } from 'react';
import { Sun, Cloud, CloudRain, Wind, Droplets, Thermometer, Snowflake, Loader2, MapPin, AlertTriangle, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { aiApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

interface CurrentWeather {
  temperature: number;
  feelsLike: number;
  tempMin: number;
  tempMax: number;
  humidity: number;
  condition: string;
  conditionType: string;
  description: string;
  windSpeed: number;
  rainfall: number;
  uvIndex: number | null;
  sunrise: string | null;
  sunset: string | null;
  city: string;
  country: string;
  visibility: number | null;
  pressure: number;
}

interface ForecastDay {
  day: string;
  date: string;
  temp: number;
  tempMin: number;
  tempMax: number;
  humidity: number;
  condition: string;
  conditionLabel: string;
  rainfall: number;
  rainMm: number;
  windSpeed: number;
}

interface Advisory {
  type: string;
  icon: string;
  message: string;
}

const weatherIcons: Record<string, React.ElementType> = {
  sunny: Sun,
  cloudy: Cloud,
  rainy: CloudRain,
  snowy: Snowflake,
};

const Weather: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [current, setCurrent] = useState<CurrentWeather | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [forecastCity, setForecastCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const location = user?.location || 'Delhi';

  const fetchWeather = async () => {
    setLoading(true);
    setError(null);

    try {
      const [currentRes, forecastRes, advisoryRes] = await Promise.allSettled([
        aiApi.getCurrentWeather(location),
        aiApi.getWeatherForecast(location, 7),
        aiApi.getWeatherAdvisory(location)
      ]);

      if (currentRes.status === 'fulfilled' && currentRes.value.success) {
        setCurrent(currentRes.value.current);
      } else {
        setError('Could not fetch weather. Check server & API key.');
      }

      if (forecastRes.status === 'fulfilled' && forecastRes.value.success) {
        setForecast(forecastRes.value.forecast);
        setForecastCity(forecastRes.value.city || '');
      }

      if (advisoryRes.status === 'fulfilled' && advisoryRes.value.success) {
        setAdvisories(advisoryRes.value.advisories || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load weather data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();
  }, [location]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading live weather for {location}...</p>
      </div>
    );
  }

  if (error && !current) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <p className="text-destructive font-medium">{error}</p>
        <p className="text-sm text-muted-foreground">
          Make sure <code>OPENWEATHER_API_KEY</code> is set in your backend <code>.env</code> file and the server is running.
        </p>
        <Button onClick={fetchWeather} variant="outline" size="sm">
          <RefreshCw size={16} className="mr-2" /> Try Again
        </Button>
      </div>
    );
  }

  const CurrentIcon = current ? (weatherIcons[current.conditionType] || Cloud) : Sun;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('weatherForecast')}</h1>
        <Button onClick={fetchWeather} variant="ghost" size="sm" className="gap-1">
          <RefreshCw size={14} /> Refresh
        </Button>
      </div>

      {/* Current Weather */}
      {current && (
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-sky to-sky/70 p-6 text-white">
            <div className="flex items-center gap-1 text-sm opacity-80 mb-1">
              <MapPin size={14} />
              <span>{current.city}, {current.country}</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-6xl font-bold">{current.temperature}°C</span>
                <p className="text-xl mt-2 capitalize">{current.description}</p>
                <p className="text-sm opacity-80 mt-1">
                  Feels like {current.feelsLike}°C • H:{current.tempMax}° L:{current.tempMin}°
                </p>
              </div>
              <CurrentIcon size={80} strokeWidth={1.5} className="animate-pulse-soft" />
            </div>
            <div className="grid grid-cols-4 gap-4 mt-6 pt-4 border-t border-white/20">
              <div className="text-center">
                <Droplets size={20} className="mx-auto mb-1" />
                <p className="text-sm opacity-80">{t('humidity')}</p>
                <p className="font-bold">{current.humidity}%</p>
              </div>
              <div className="text-center">
                <Wind size={20} className="mx-auto mb-1" />
                <p className="text-sm opacity-80">{t('wind')}</p>
                <p className="font-bold">{current.windSpeed} km/h</p>
              </div>
              <div className="text-center">
                <CloudRain size={20} className="mx-auto mb-1" />
                <p className="text-sm opacity-80">{t('rainfall')}</p>
                <p className="font-bold">{current.rainfall} mm</p>
              </div>
              <div className="text-center">
                <Thermometer size={20} className="mx-auto mb-1" />
                <p className="text-sm opacity-80">Pressure</p>
                <p className="font-bold">{current.pressure} hPa</p>
              </div>
            </div>
            {(current.sunrise || current.sunset) && (
              <div className="flex justify-center gap-8 mt-4 pt-3 border-t border-white/20 text-sm opacity-80">
                {current.sunrise && <span>🌅 Sunrise: {current.sunrise}</span>}
                {current.sunset && <span>🌇 Sunset: {current.sunset}</span>}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Farming Advisory */}
      {advisories.length > 0 && (
        <div>
          <h2 className="text-xl font-bold mb-3">🌾 Farming Advisory</h2>
          <div className="space-y-2">
            {advisories.map((advisory, idx) => (
              <Card key={idx} className={`border-l-4 ${advisory.type === 'warning' ? 'border-l-destructive bg-destructive/5' :
                advisory.type === 'caution' ? 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-950/20' :
                  advisory.type === 'good' ? 'border-l-green-500 bg-green-50 dark:bg-green-950/20' :
                    'border-l-blue-500 bg-blue-50 dark:bg-blue-950/20'
                }`}>
                <CardContent className="p-3 flex items-start gap-2">
                  <span className="text-lg">{advisory.icon}</span>
                  <p className="text-sm">{advisory.message}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 7 Day Forecast */}
      {forecast.length > 0 && (
        <div>
          <h2 className="text-xl font-bold mb-4">
            {forecast.length}-Day {t('forecast')} {forecastCity ? `— ${forecastCity}` : ''}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-2">
            {forecast.map((day, i) => {
              const Icon = weatherIcons[day.condition] || Cloud;
              return (
                <Card key={day.date} className={i === 0 ? 'border-2 border-primary' : ''}>
                  <CardContent className="p-3 text-center">
                    <p className="font-medium text-sm">{day.day}</p>
                    <p className="text-xs text-muted-foreground">{day.date.slice(5)}</p>
                    <Icon size={28} className="mx-auto my-2 text-primary" />
                    <p className="text-lg font-bold">{day.temp}°</p>
                    <p className="text-xs text-muted-foreground">{day.tempMin}° / {day.tempMax}°</p>
                    {day.rainfall > 0 && (
                      <p className="text-xs text-blue-500 mt-1">🌧 {day.rainfall}%</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      💧{day.humidity}% 💨{day.windSpeed}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default Weather;
