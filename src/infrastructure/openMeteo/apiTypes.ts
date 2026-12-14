
// Open-Meteo's response shapes. These never leave this folder: normalizers translate them to domain types.
export type Series = (number | null)[] | undefined;

export interface ForecastResponse {
  daily?: {
    time?: string[];
    weather_code?: Series;
    temperature_2m_max?: Series;
    temperature_2m_min?: Series;
    precipitation_sum?: Series;
    precipitation_probability_max?: Series;
    snowfall_sum?: Series;
    wind_speed_10m_max?: Series;
    wind_gusts_10m_max?: Series;
    sunshine_duration?: Series;
    daylight_duration?: Series;
  };
  hourly?: { time?: string[]; snow_depth?: Series };
}

export interface MarineResponse {
  latitude?: number;
  longitude?: number; // the ocean grid cell actually used
  daily?: {
    time?: string[];
    wave_height_max?: Series;
    wave_period_max?: Series;
    swell_wave_height_max?: Series;
    swell_wave_period_max?: Series;
  };
}

export interface GeocodeResponse {
  results?: {
    id: number;
    name: string;
    admin1?: string;
    country?: string;
    country_code?: string;
    latitude: number;
    longitude: number;
    elevation?: number;
    timezone?: string;
  }[];
}
