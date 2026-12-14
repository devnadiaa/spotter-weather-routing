import logging
import re
import os
import time
import requests

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from django.core.cache import cache


logger = logging.getLogger(__name__)

BASE_URL = "https://api.open-meteo.com/v1/forecast"
NWS_POINTS_URL = "https://api.weather.gov/points"
WEATHERAPI_URL = "https://api.weatherapi.com/v1/forecast.json"

WEATHERAPI_KEY = os.environ.get("WEATHERAPI_KEY", "")

CACHE_TIMEOUT = 21600
STALE_CACHE_TIMEOUT = 86400
NWS_CACHE_TIMEOUT = 3600
NWS_POINTS_CACHE_TIMEOUT = 604800

MAX_RETRIES = 1
RETRY_DELAY = 2
REQUEST_TIMEOUT = 20

BATCH_SIZE = 50
NWS_MAX_WORKERS = 6
WEATHERAPI_MAX_WORKERS = 4

NWS_HEADERS = {
    "User-Agent": "SpotterRoute/1.0",
    "Accept": "application/geo+json",
}


def make_weather_request(params):
    for attempt in range(MAX_RETRIES + 1):
        response = None

        try:
            response = requests.get(
                BASE_URL,
                params=params,
                timeout=REQUEST_TIMEOUT,
            )

            if response.status_code == 429:
                response.raise_for_status()

            if response.status_code >= 500:
                if attempt < MAX_RETRIES:
                    response.close()
                    time.sleep(RETRY_DELAY)
                    continue

            response.raise_for_status()

            return response.json()

        except requests.exceptions.RequestException as error:
            if response is not None:
                response.close()

            if attempt >= MAX_RETRIES:
                raise

            if (
                error.response is not None
                and error.response.status_code < 500
            ):
                raise

            time.sleep(RETRY_DELAY)

        finally:
            if response is not None:
                response.close()

    raise requests.exceptions.RequestException(
        "Weather forecast is temporarily unavailable."
    )


def parse_weather_data(data):
    hourly = data.get("hourly", {})
    times = hourly.get("time", [])

    if not times:
        raise ValueError(
            "Weather forecast data is unavailable."
        )

    forecast = []

    for index, forecast_time in enumerate(times):
        snowfall_cm = hourly["snowfall"][index] or 0

        forecast.append({
            "time": forecast_time,
            "temperature": hourly["temperature_2m"][index],
            "wind_speed": hourly["wind_speed_10m"][index],
            "rainfall": hourly["precipitation"][index] or 0,
            "snowfall": round(snowfall_cm / 2.54, 3),
        })

    return {
        "latitude": data["latitude"],
        "longitude": data["longitude"],
        "timezone": data.get("timezone"),
        "forecast": forecast,
        "source": "Open-Meteo",
    }


def parse_valid_time(valid_time):
    start_string, duration_string = valid_time.split("/")

    start_time = datetime.fromisoformat(
        start_string.replace("Z", "+00:00")
    )

    duration_match = re.search(
        r"PT(?:(\d+)H)?(?:(\d+)M)?",
        duration_string,
    )

    if not duration_match:
        return None, None

    hours = int(duration_match.group(1) or 0)
    minutes = int(duration_match.group(2) or 0)

    end_time = start_time + timedelta(
        hours=hours,
        minutes=minutes,
    )

    return start_time, end_time


def get_interval_amount(values, target_time):
    if not values:
        return 0

    for item in values:
        if item.get("value") is None:
            continue

        start_time, end_time = parse_valid_time(
            item["validTime"]
        )

        if start_time is None:
            continue

        if start_time <= target_time < end_time:
            duration_hours = (
                end_time - start_time
            ).total_seconds() / 3600

            if duration_hours <= 0:
                continue

            amount_mm = float(item["value"])
            hourly_mm = amount_mm / duration_hours

            return hourly_mm / 25.4

    return 0


def parse_nws_wind(wind_speed):
    if not wind_speed:
        return 0

    numbers = re.findall(
        r"\d+(?:\.\d+)?",
        wind_speed,
    )

    if not numbers:
        return 0

    return max(float(number) for number in numbers)


def is_nws_supported(latitude, longitude):
    return (
        24 <= latitude <= 50
        and -125 <= longitude <= -66
    )


def get_location_key(location):
    latitude = round(float(location["latitude"]), 3)
    longitude = round(float(location["longitude"]), 3)

    return f"weather_v2_{latitude}_{longitude}"


def save_weather_cache(key, weather_data):
    cache.set(
        key,
        weather_data,
        CACHE_TIMEOUT,
    )

    cache.set(
        f"{key}_stale",
        weather_data,
        STALE_CACHE_TIMEOUT,
    )


def fetch_nws_weather(latitude, longitude):
    points_key = (
        f"nws_points_v2_{round(latitude, 3)}_"
        f"{round(longitude, 3)}"
    )

    points_data = cache.get(points_key)

    if not points_data:
        response = requests.get(
            f"{NWS_POINTS_URL}/{latitude},{longitude}",
            headers=NWS_HEADERS,
            timeout=8,
        )

        response.raise_for_status()

        properties = response.json()["properties"]

        timezone_name = properties.get("timeZone") or "UTC"

        try:
            ZoneInfo(timezone_name)
        except Exception:
            timezone_name = "UTC"

        points_data = {
            "hourly_url": properties.get("forecastHourly"),
            "grid_url": properties.get("forecastGridData"),
            "timezone": timezone_name,
        }

        if not points_data["hourly_url"] or not points_data["grid_url"]:
            raise ValueError(
                "NWS forecast is unavailable for this location."
            )

        cache.set(
            points_key,
            points_data,
            NWS_POINTS_CACHE_TIMEOUT,
        )

    hourly_url = points_data["hourly_url"]
    grid_url = points_data["grid_url"]
    timezone_name = points_data.get("timezone") or "UTC"

    try:
        local_timezone = ZoneInfo(timezone_name)
    except Exception:
        timezone_name = "UTC"
        local_timezone = timezone.utc

    forecast_key = f"nws_forecast_{hourly_url}"
    grid_key = f"nws_grid_{grid_url}"

    hourly_data = cache.get(forecast_key)
    grid_data = cache.get(grid_key)

    requests_to_make = {}

    if not hourly_data:
        requests_to_make["hourly"] = hourly_url

    if not grid_data:
        requests_to_make["grid"] = grid_url

    if requests_to_make:
        with ThreadPoolExecutor(max_workers=2) as executor:
            futures = {
                executor.submit(
                    requests.get,
                    url,
                    headers=NWS_HEADERS,
                    timeout=10,
                ): name
                for name, url in requests_to_make.items()
            }

            for future in as_completed(futures):
                name = futures[future]
                response = future.result()

                response.raise_for_status()
                result = response.json()

                if name == "hourly":
                    hourly_data = result
                    cache.set(
                        forecast_key,
                        hourly_data,
                        NWS_CACHE_TIMEOUT,
                    )
                else:
                    grid_data = result
                    cache.set(
                        grid_key,
                        grid_data,
                        NWS_CACHE_TIMEOUT,
                    )

    hourly_periods = (
        hourly_data.get("properties", {})
        .get("periods", [])
    )

    grid_properties = grid_data.get(
        "properties",
        {},
    )

    precipitation_values = (
        grid_properties.get(
            "quantitativePrecipitation", {}
        ).get("values", [])
    )

    snowfall_values = (
        grid_properties.get(
            "snowfallAmount", {}
        ).get("values", [])
    )

    forecast = []

    for period in hourly_periods[:72]:
        start_time = datetime.fromisoformat(
            period["startTime"]
        )

        if start_time.tzinfo is None:
            start_time = start_time.replace(
                tzinfo=timezone.utc
            )

        target_time = start_time.astimezone(
            timezone.utc
        )

        local_time = start_time.astimezone(
            local_timezone
        )

        temperature_f = period.get("temperature", 0)

        temperature_c = round(
            (temperature_f - 32) * 5 / 9,
            2,
        )

        rainfall = get_interval_amount(
            precipitation_values,
            target_time,
        )

        snowfall = get_interval_amount(
            snowfall_values,
            target_time,
        )

        forecast.append({
            "time": local_time.strftime(
                "%Y-%m-%dT%H:00"
            ),
            "temperature": temperature_c,
            "wind_speed": parse_nws_wind(
                period.get("windSpeed")
            ),
            "rainfall": round(rainfall, 3),
            "snowfall": round(snowfall, 3),
        })

    if not forecast:
        raise ValueError(
            "NWS hourly forecast data is unavailable."
        )

    return {
        "latitude": latitude,
        "longitude": longitude,
        "timezone": timezone_name,
        "forecast": forecast,
        "source": "NWS",
    }


def fetch_weatherapi_weather(latitude, longitude):
    if not WEATHERAPI_KEY:
        raise ValueError(
            "WEATHERAPI_KEY is not configured."
        )

    cache_key = (
        f"weatherapi_fallback_"
        f"{round(latitude, 3)}_"
        f"{round(longitude, 3)}"
    )

    cached_data = cache.get(cache_key)

    if cached_data:
        return cached_data

    response = requests.get(
        WEATHERAPI_URL,
        params={
            "key": WEATHERAPI_KEY,
            "q": f"{latitude},{longitude}",
            "days": 4,
            "aqi": "no",
            "alerts": "no",
        },
        timeout=15,
    )

    response.raise_for_status()

    data = response.json()

    location_data = data.get("location", {})
    forecast_days = (
        data.get("forecast", {})
        .get("forecastday", [])
    )

    if not forecast_days:
        raise ValueError(
            "WeatherAPI forecast data is unavailable."
        )

    forecast = []

    for forecast_day in forecast_days:
        for hour in forecast_day.get("hour", []):
            forecast_time = hour.get("time")

            if not forecast_time:
                continue

            forecast.append({
                "time": forecast_time.replace(" ", "T"),
                "temperature": hour.get("temp_c", 0),
                "wind_speed": round(
                    hour.get("wind_kph", 0) / 1.609344,
                    3,
                ),
                "rainfall": round(
                    hour.get("precip_mm", 0) / 25.4,
                    3,
                ),
                "snowfall": round(
                    hour.get("snow_cm", 0) / 2.54,
                    3,
                ),
            })

    if not forecast:
        raise ValueError(
            "WeatherAPI hourly forecast is unavailable."
        )

    weather_data = {
        "latitude": location_data.get("lat", latitude),
        "longitude": location_data.get("lon", longitude),
        "timezone": location_data.get("tz_id") or "UTC",
        "forecast": forecast,
        "source": "WeatherAPI",
    }

    cache.set(
        cache_key,
        weather_data,
        CACHE_TIMEOUT,
    )

    return weather_data


def fetch_weather_batch(location_items):
    params = {
        "latitude": ",".join(
            str(item[1]["latitude"])
            for item in location_items
        ),
        "longitude": ",".join(
            str(item[1]["longitude"])
            for item in location_items
        ),
        "hourly": (
            "temperature_2m,"
            "wind_speed_10m,"
            "precipitation,"
            "snowfall"
        ),
        "forecast_days": 7,
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
        "timezone": "auto",
    }

    data = make_weather_request(params)

    if isinstance(data, dict):
        data = [data]

    if len(data) != len(location_items):
        raise ValueError(
            "Weather forecast data is incomplete."
        )

    results = {}

    for (key, _), weather_item in zip(location_items, data):
        weather_data = parse_weather_data(weather_item)

        save_weather_cache(key, weather_data)
        results[key] = weather_data

    return results


def fetch_weather_fallback(item):
    key, location = item

    stale_data = cache.get(f"{key}_stale")

    if stale_data:
        logger.info(
            "Using stale weather cache for %s",
            key,
        )
        return key, stale_data

    latitude = location["latitude"]
    longitude = location["longitude"]

    if is_nws_supported(latitude, longitude):
        try:
            weather_data = fetch_nws_weather(
                latitude,
                longitude,
            )

            save_weather_cache(key, weather_data)

            return key, weather_data

        except Exception as error:
            logger.warning(
                "NWS fallback failed for %s: %s",
                key,
                error,
            )

    weather_data = fetch_weatherapi_weather(
        latitude,
        longitude,
    )

    save_weather_cache(key, weather_data)

    return key, weather_data


def get_weather_forecasts(locations):
    results = {}
    missing_locations = {}

    for location in locations:
        key = get_location_key(location)

        if key in results or key in missing_locations:
            continue

        cached_data = cache.get(key)

        if cached_data:
            results[key] = cached_data
        else:
            missing_locations[key] = {
                "latitude": round(
                    float(location["latitude"]), 3
                ),
                "longitude": round(
                    float(location["longitude"]), 3
                ),
            }

    location_items = list(missing_locations.items())

    for start in range(0, len(location_items), BATCH_SIZE):
        batch = location_items[
            start:start + BATCH_SIZE
        ]

        try:
            batch_results = fetch_weather_batch(batch)
            results.update(batch_results)

        except (
            requests.exceptions.RequestException,
            ValueError,
            KeyError,
            IndexError,
        ) as error:
            logger.warning(
                "Open-Meteo batch failed: %s",
                error,
            )

            failed_items = []

            with ThreadPoolExecutor(
                max_workers=WEATHERAPI_MAX_WORKERS
            ) as executor:
                futures = {
                    executor.submit(
                        fetch_weather_fallback,
                        item,
                    ): item[0]
                    for item in batch
                }

                for future in as_completed(futures):
                    try:
                        result_key, weather_data = future.result()
                        results[result_key] = weather_data

                    except Exception as fallback_error:
                        failed_key = futures[future]

                        logger.error(
                            "All weather sources failed for %s: %s",
                            failed_key,
                            fallback_error,
                        )

                        failed_items.append(failed_key)

            if failed_items:
                raise requests.exceptions.RequestException(
                    "Weather forecast is temporarily unavailable "
                    "for some checkpoints."
                )

    return [
        results[get_location_key(location)]
        for location in locations
    ]


def get_weather_forecast(latitude, longitude):
    results = get_weather_forecasts([
        {
            "latitude": latitude,
            "longitude": longitude,
        }
    ])

    return results[0]


def get_weather_at_eta(weather_data, eta):
    forecast = weather_data["forecast"]

    if not forecast:
        raise ValueError(
            "Weather forecast data is unavailable."
        )

    timezone_name = weather_data.get("timezone") or "UTC"

    try:
        local_timezone = ZoneInfo(timezone_name)
    except Exception:
        local_timezone = timezone.utc

    if eta.tzinfo is None:
        eta = eta.replace(tzinfo=local_timezone)
    else:
        eta = eta.astimezone(local_timezone)

    target_time = eta.replace(
        minute=0,
        second=0,
        microsecond=0,
    )

    target_string = target_time.strftime(
        "%Y-%m-%dT%H:00"
    )

    for item in forecast:
        if item["time"] == target_string:
            return item

    available = [
        item for item in forecast
        if item["time"] >= target_string
    ]

    if available:
        return available[0]

    return forecast[-1]


def get_weather_at_forecast_hour(weather_data, forecast_hour):
    forecast = weather_data["forecast"]

    if not forecast:
        raise ValueError(
            "Weather forecast data is unavailable."
        )

    target_index = max(
        0,
        min(int(forecast_hour), 48),
    )

    target_time = forecast[0]["time"]
    target_string = target_time[:13] + ":00"

    start_index = next(
        (
            index
            for index, item in enumerate(forecast)
            if item["time"] >= target_string
        ),
        0,
    )

    selected_index = min(
        start_index + target_index,
        len(forecast) - 1,
    )

    return forecast[selected_index]