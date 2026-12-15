from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from math import radians, sin, cos, sqrt, atan2

from .weather_service import get_weather_forecasts, get_weather_at_eta
from .risk_engine import calculate_weather_risk


MILES_TO_METERS = 1609.344

RISK_VALUES = {
    "Low": 1,
    "Moderate": 2,
    "High": 3,
    "Severe": 4,
    "No Travel": 5,
}


def calculate_distance(point1, point2):
    earth_radius = 6371000

    lat1 = radians(point1["lat"])
    lat2 = radians(point2["lat"])

    lat_difference = radians(point2["lat"] - point1["lat"])
    lon_difference = radians(point2["lon"] - point1["lon"])

    value = (
        sin(lat_difference / 2) ** 2
        + cos(lat1) * cos(lat2)
        * sin(lon_difference / 2) ** 2
    )

    return earth_radius * 2 * atan2(
        sqrt(value),
        sqrt(1 - value)
    )


def interpolate_point(point1, point2, ratio):
    return {
        "lat": point1["lat"] + (
            point2["lat"] - point1["lat"]
        ) * ratio,
        "lon": point1["lon"] + (
            point2["lon"] - point1["lon"]
        ) * ratio,
    }


def generate_checkpoints(route_points, interval_miles):
    if not route_points:
        return []

    segment_distances = []
    total_distance = 0

    for index in range(len(route_points) - 1):
        distance = calculate_distance(
            route_points[index],
            route_points[index + 1]
        )

        segment_distances.append(distance)
        total_distance += distance

    if total_distance == 0:
        return []

    interval_meters = interval_miles * MILES_TO_METERS

    checkpoints = []
    target_distance = interval_meters
    traversed_distance = 0
    segment_index = 0

    while target_distance < total_distance:
        while (
            segment_index < len(segment_distances)
            and traversed_distance + segment_distances[segment_index]
            < target_distance
        ):
            traversed_distance += segment_distances[segment_index]
            segment_index += 1

        if segment_index >= len(segment_distances):
            break

        segment_distance = segment_distances[segment_index]

        if segment_distance > 0:
            ratio = (
                target_distance - traversed_distance
            ) / segment_distance

            point = interpolate_point(
                route_points[segment_index],
                route_points[segment_index + 1],
                ratio
            )

            checkpoints.append({
                "checkpoint_number": len(checkpoints) + 1,
                "distance_miles": round(
                    target_distance / MILES_TO_METERS, 2
                ),
                "latitude": point["lat"],
                "longitude": point["lon"],
            })

        target_distance += interval_meters

    checkpoints.insert(0, {
        "checkpoint_number": 0,
        "distance_miles": 0,
        "latitude": route_points[0]["lat"],
        "longitude": route_points[0]["lon"],
    })

    checkpoints.append({
        "checkpoint_number": len(checkpoints),
        "distance_miles": round(
            total_distance / MILES_TO_METERS, 2
        ),
        "latitude": route_points[-1]["lat"],
        "longitude": route_points[-1]["lon"],
    })

    return checkpoints


def get_departure_datetime(
    departure_time=None,
    origin_timezone="UTC"
):
    try:
        local_timezone = ZoneInfo(origin_timezone)
    except Exception:
        local_timezone = timezone.utc

    if not departure_time:
        return datetime.now(local_timezone)

    try:
        parsed_time = datetime.fromisoformat(
            departure_time.replace("Z", "+00:00")
        )

        if parsed_time.tzinfo is None:
            parsed_time = parsed_time.replace(
                tzinfo=local_timezone
            )

        return parsed_time

    except (ValueError, TypeError):
        raise ValueError(
            "Invalid departure date and time. Please select a valid date and time."
        )


def calculate_checkpoint_eta(departure_datetime, travel_seconds):
    return (
        departure_datetime.astimezone(timezone.utc)
        + timedelta(seconds=travel_seconds)
    )


def get_checkpoint_local_eta(eta, weather_data):
    timezone_name = weather_data.get("timezone") or "UTC"

    try:
        local_timezone = ZoneInfo(timezone_name)
    except Exception:
        local_timezone = timezone.utc

    return eta.astimezone(local_timezone)


def analyze_route_weather(
    route,
    load_weight,
    interval_miles,
    departure_time=None
):
    checkpoints = generate_checkpoints(
        route["points"],
        interval_miles
    )

    if not checkpoints:
        raise ValueError("Unable to generate route checkpoints.")

    total_distance = route["distance_meters"]
    total_travel_seconds = route["travel_time_seconds"]

    weather_locations = [
        {
            "latitude": checkpoint["latitude"],
            "longitude": checkpoint["longitude"],
        }
        for checkpoint in checkpoints
    ]

    weather_forecasts = get_weather_forecasts(
        weather_locations
    )

    origin_timezone = weather_forecasts[0].get(
        "timezone"
    ) or "UTC"

    departure_datetime = get_departure_datetime(
        departure_time,
        origin_timezone
    )

    results = []

    for checkpoint, weather_data in zip(
        checkpoints,
        weather_forecasts
    ):
        distance_meters = (
            checkpoint["distance_miles"] * MILES_TO_METERS
        )

        progress = min(
            distance_meters / total_distance,
            1
        ) if total_distance else 0

        eta = calculate_checkpoint_eta(
            departure_datetime,
            total_travel_seconds * progress
        )

        weather = get_weather_at_eta(
            weather_data,
            eta
        )

        try:
           origin_timezone_object = ZoneInfo(origin_timezone)
        except Exception:
           origin_timezone_object = timezone.utc

        local_eta = eta.astimezone(origin_timezone_object)

        risk = calculate_weather_risk(
            {
                "wind_speed": weather["wind_speed"],
                "rainfall": weather["rainfall"],
                "snowfall": weather["snowfall"],
            },
            load_weight
        )

        results.append({
            **checkpoint,
            "eta": local_eta.isoformat(),
            "origin_timezone": origin_timezone,
            "weather": weather,
            "overall_risk": risk["overall_risk"],
            "risk_details": risk["risk_details"],
        })

    return results


def calculate_route_score(checkpoints):
    if not checkpoints:
        return {
            "severe_checkpoints": 0,
            "high_checkpoints": 0,
            "severe_miles": 0,
            "high_miles": 0,
            "average_risk": 0,
        }

    severe_checkpoints = 0
    high_checkpoints = 0

    severe_miles = 0
    high_miles = 0

    weighted_risk = 0
    total_miles = 0

    for index in range(len(checkpoints) - 1):
        current_checkpoint = checkpoints[index]
        next_checkpoint = checkpoints[index + 1]

        current_risk = current_checkpoint["overall_risk"]
        next_risk = next_checkpoint["overall_risk"]

        current_value = RISK_VALUES[current_risk]
        next_value = RISK_VALUES[next_risk]

        segment_risk = (
            current_risk
            if current_value >= next_value
            else next_risk
        )

        segment_miles = (
            next_checkpoint["distance_miles"]
            - current_checkpoint["distance_miles"]
        )

        if segment_risk in ["Severe", "No Travel"]:
            severe_miles += segment_miles

        elif segment_risk == "High":
            high_miles += segment_miles

        weighted_risk += (
            RISK_VALUES[segment_risk] * segment_miles
        )

        total_miles += segment_miles

    for checkpoint in checkpoints:
        risk = checkpoint["overall_risk"]

        if risk in ["Severe", "No Travel"]:
            severe_checkpoints += 1

        elif risk == "High":
            high_checkpoints += 1

    average_risk = (
        weighted_risk / total_miles
        if total_miles > 0
        else 0
    )

    return {
        "severe_checkpoints": severe_checkpoints,
        "high_checkpoints": high_checkpoints,
        "severe_miles": round(severe_miles, 2),
        "high_miles": round(high_miles, 2),
        "average_risk": round(average_risk, 2),
    }


def analyze_multiple_routes_weather(
    routes,
    load_weight,
    interval_miles,
    departure_time=None
):
    route_checkpoints = []
    all_weather_locations = []

    for route in routes:
        checkpoints = generate_checkpoints(
            route["points"],
            interval_miles
        )

        if not checkpoints:
            raise ValueError(
                "Unable to generate route checkpoints."
            )

        route_checkpoints.append(checkpoints)

        for checkpoint in checkpoints:
            all_weather_locations.append({
                "latitude": checkpoint["latitude"],
                "longitude": checkpoint["longitude"],
            })

    all_weather_forecasts = get_weather_forecasts(
        all_weather_locations
    )

    if not all_weather_forecasts:
        raise ValueError(
            "Weather forecast data is unavailable."
        )

    origin_timezone = all_weather_forecasts[0].get(
        "timezone"
    ) or "UTC"

    departure_datetime = get_departure_datetime(
        departure_time,
        origin_timezone
    )

    try:
        origin_timezone_object = ZoneInfo(origin_timezone)
    except Exception:
        origin_timezone_object = timezone.utc

    analyzed_routes = []
    forecast_index = 0

    for route, checkpoints in zip(
        routes,
        route_checkpoints
    ):
        results = []

        total_distance = route["distance_meters"]
        total_travel_seconds = route["travel_time_seconds"]

        for checkpoint in checkpoints:
            weather_data = all_weather_forecasts[
                forecast_index
            ]

            forecast_index += 1

            distance_meters = (
                checkpoint["distance_miles"] * MILES_TO_METERS
            )

            progress = min(
                distance_meters / total_distance,
                1
            ) if total_distance else 0

            eta = calculate_checkpoint_eta(
                departure_datetime,
                total_travel_seconds * progress
            )

            weather = get_weather_at_eta(
                weather_data,
                eta
            )

            local_eta = eta.astimezone(origin_timezone_object)

            risk = calculate_weather_risk(
                {
                    "wind_speed": weather["wind_speed"],
                    "rainfall": weather["rainfall"],
                    "snowfall": weather["snowfall"],
                },
                load_weight
            )

            results.append({
                **checkpoint,
                "eta": local_eta.isoformat(),
                "origin_timezone": origin_timezone,
                "weather": weather,
                "overall_risk": risk["overall_risk"],
                "risk_details": risk["risk_details"],
            })

        analyzed_routes.append(results)

    return analyzed_routes
