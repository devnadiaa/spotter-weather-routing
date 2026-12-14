import requests
import time
import threading

from django.core.cache import cache


BASE_URL = "https://api.open-meteo.com/v1/forecast"
CACHE_TIMEOUT = 21600
STALE_CACHE_TIMEOUT = 86400
MAX_RETRIES = 2
BATCH_SIZE = 5
REQUEST_LOCK = threading.Lock()


def make_weather_request(params):
    with REQUEST_LOCK:
        for attempt in range(MAX_RETRIES + 1):
            response = requests.get(
                BASE_URL,
                params=params,
                timeout=15,
            )

            if response.status_code == 429:
                if attempt == MAX_RETRIES:
                    response.raise_for_status()

                retry_after = response.headers.get("Retry-After")

                try:
                    wait_time = float(retry_after)
                except (TypeError, ValueError):
                    wait_time = 2 ** (attempt + 1)

                time.sleep(min(wait_time, 5))
                continue

            response.raise_for_status()
            return response.json()

    raise requests.exceptions.RequestException(
        "Weather forecast is temporarily unavailable."
    )


def parse_weather_data(data):
    hourly = data.get("hourly", {})
    times = hourly.get("time", [])

    if not times:
        raise ValueError("Weather forecast data is unavailable.")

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
    }


def get_location_key(location):
    latitude = round(float(location["latitude"]), 3)
    longitude = round(float(location["longitude"]), 3)

    return f"weather_{latitude}_{longitude}"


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
        "forecast_days": 3,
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

        cache.set(
            key,
            weather_data,
            CACHE_TIMEOUT
        )

        cache.set(
            f"{key}_stale",
            weather_data,
            STALE_CACHE_TIMEOUT
        )

        results[key] = weather_data

    return results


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
        ):
            for key, _ in batch:
                stale_data = cache.get(f"{key}_stale")

                if stale_data:
                    results[key] = stale_data
                else:
                    raise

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

    target_time = eta.replace(
        minute=0,
        second=0,
        microsecond=0
    )

    target_string = target_time.strftime("%Y-%m-%dT%H:00")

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
        raise ValueError("Weather forecast data is unavailable.")

    target_index = max(
        0,
        min(int(forecast_hour), 48)
    )

    target_time = forecast[0]["time"]
    target_string = target_time[:13] + ":00"

    start_index = next(
        (
            index
            for index, item in enumerate(forecast)
            if item["time"] >= target_string
        ),
        0
    )

    selected_index = min(
        start_index + target_index,
        len(forecast) - 1
    )

    return forecast[selected_index]