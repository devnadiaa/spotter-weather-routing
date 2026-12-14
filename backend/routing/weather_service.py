import requests


BASE_URL = "https://api.open-meteo.com/v1/forecast"


def get_weather_forecast(latitude, longitude):
    params = {
        "latitude": latitude,
        "longitude": longitude,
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

    response = requests.get(
        BASE_URL,
        params=params,
        timeout=30,
    )

    response.raise_for_status()

    data = response.json()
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
