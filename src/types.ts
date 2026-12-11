export type Condition =
  | "sunny"
  | "clear-night"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "light-rain"
  | "rain"
  | "storm"
  | "snow";

export interface City {
  id: string;
  name: string;
  country: string;
  countryCode?: string;
  region?: string;
  lat: number;
  lon: number;
  /** Approx. temperature used by the mock generator (°C) */
  base?: number;
  /** 0..1 – how rainy the climate is (mock generator only) */
  wet?: number;
  image?: string;
  /** This location is a clearly labeled local demo because it could not be geocoded. */
  synthetic?: boolean;
}

export interface CurrentWeather {
  temp: number; // °C
  feelsLike: number;
  condition: Condition;
  high: number;
  low: number;
  humidity: number; // %
  wind: number; // km/h
  windGust: number;
  windDeg: number;
  uv: number;
  visibility: number; // km
  pressure: number; // hPa
  dewPoint: number;
  cloudCover: number; // %
  precip: number; // % probability
  sunrise: number; // ts ms
  sunset: number;
  moonPhase: number; // 0..1
}

export interface HourlyPoint {
  ts: number;
  hour: number;
  temp: number;
  feelsLike: number;
  condition: Condition;
  precip: number;
  wind: number;
  humidity: number;
}

export interface DailyPoint {
  ts: number;
  condition: Condition;
  high: number;
  low: number;
  precip: number;
  wind: number;
  humidity: number;
  uv: number;
  sunrise: number;
  sunset: number;
}

export interface MonthlyPoint {
  ts: number;
  high: number;
  low: number;
  mean: number;
  condition: Condition;
}

export interface AirQuality {
  aqi: number; // US-style 0..500
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  so2: number;
  co: number;
}

export type AlertKind = "severe" | "rain" | "uv" | "daily" | "info";

export interface WeatherAlert {
  id: string;
  title: string;
  desc: string;
  severity: "info" | "warning" | "danger";
  kind: AlertKind;
  ts: number;
}

export interface WeatherBundle {
  city: City;
  source: "mock" | "live";
  tz: number; // seconds offset from UTC for the city
  updatedAt: number;
  current: CurrentWeather;
  hourlyByDay: HourlyPoint[][]; // 7 days x 24 hours
  daily: DailyPoint[]; // 7 days
  monthly: MonthlyPoint[]; // 30 days
  air: AirQuality;
  alerts: WeatherAlert[];
}

export interface Summary {
  temp: number;
  condition: Condition;
  high: number;
  low: number;
  precip: number;
  wind: number;
  cloud: number;
  pressure: number;
  humidity: number;
}

export type AccentKey = "gold" | "sky" | "emerald" | "rose" | "violet";

export interface Settings {
  tempUnit: "C" | "F";
  windUnit: "kmh" | "mph" | "ms";
  pressureUnit: "hPa" | "inHg" | "mmHg";
  distanceUnit: "km" | "mi";
  timeFormat: "12h" | "24h";
  accent: AccentKey;
  animations: boolean;
  useLive: boolean;
  apiKey: string;
  notifications: {
    severe: boolean;
    daily: boolean;
    rain: boolean;
    uv: boolean;
  };
}

export type PageId = "home" | "forecast" | "maps" | "favorites" | "settings";

export interface ApiConfig {
  useLive: boolean;
  apiKey: string;
}
