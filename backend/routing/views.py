import logging
from datetime import datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from requests.exceptions import RequestException

from .risk_engine import calculate_weather_risk
from .tomtom_service import get_truck_routes
from .weather_service import get_weather_forecasts
from .route_analysis_service import (
    analyze_multiple_routes_weather,
    calculate_route_score,
)

logger = logging.getLogger(__name__)

UTC_TIMEZONE = ZoneInfo("UTC")


@api_view(['GET'])
def home(request):
    return Response({
        "success": True,
        "message": "Spotter Weather Routing API is running!",
        "app": "Spotter Weather Routing",
        "version": "1.0.0"
    })


@api_view(['POST'])
def calculate_risk(request):
    required_fields = [
        "wind_speed",
        "rainfall",
        "snowfall",
        "load_weight"
    ]

    data = request.data

    missing_fields = [
        field for field in required_fields
        if field not in data
    ]

    if missing_fields:
        return Response({
            "success": False,
            "message": "Missing required fields.",
            "missing_fields": missing_fields
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        weather = {
            "wind_speed": float(data["wind_speed"]),
            "rainfall": float(data["rainfall"]),
            "snowfall": float(data["snowfall"])
        }

        load_weight = float(data["load_weight"])

        if any(value < 0 for value in weather.values()) or load_weight < 0:
            raise ValueError

    except (ValueError, TypeError):
        return Response({
            "success": False,
            "message": "All values must be valid non-negative numbers."
        }, status=status.HTTP_400_BAD_REQUEST)

    result = calculate_weather_risk(weather, load_weight)

    return Response({
        "success": True,
        "message": "Weather risk calculated successfully.",
        "data": result
    })


@api_view(['POST'])
def calculate_routes(request):
    data = request.data

    origin = data.get("origin")
    destination = data.get("destination")
    departure_time = data.get("departure_time", "")
    load_weight = data.get("load_weight")
    checkpoint_interval = data.get("checkpoint_interval", 25)

    if not origin or not destination:
        return Response({
            "success": False,
            "message": "Origin and destination are required."
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        load_weight = float(load_weight)
        checkpoint_interval = int(checkpoint_interval)

        if load_weight < 0:
            raise ValueError

        if checkpoint_interval not in [10, 25, 50]:
            raise ValueError

    except (ValueError, TypeError):
        return Response({
            "success": False,
            "message": "Invalid load weight or checkpoint interval."
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        result = get_truck_routes(
            origin=origin,
            destination=destination,
            departure_time=departure_time or None
        )

        analyzed_checkpoints = analyze_multiple_routes_weather(
            routes=result["routes"],
            load_weight=load_weight,
            interval_miles=checkpoint_interval,
            departure_time=departure_time
        )

        analyzed_routes = []

        for route, checkpoints in zip(
            result["routes"],
            analyzed_checkpoints
        ):
            score = calculate_route_score(checkpoints)

            analyzed_routes.append({
                **route,
                "checkpoints": checkpoints,
                "risk_summary": score,
            })

        analyzed_routes.sort(
            key=lambda route: (
                route["risk_summary"]["severe_miles"],
                route["risk_summary"]["high_miles"],
                route["risk_summary"]["average_risk"],
                route["travel_time_seconds"],
            )
        )

        for index, route in enumerate(analyzed_routes):
            route["recommendation_rank"] = index + 1
            route["recommended"] = index == 0

        return Response({
            "success": True,
            "message": "Routes and weather analysis completed.",
            "load_weight": load_weight,
            "checkpoint_interval": checkpoint_interval,
            "total_routes": len(analyzed_routes),
            "recommended_route": (
                analyzed_routes[0]["route_name"]
                if analyzed_routes else None
            ),
            "data": {
                "origin": result["origin"],
                "destination": result["destination"],
                "routes": analyzed_routes,
            }
        })

    except ValueError as error:
        logger.exception("Route analysis validation error: %s", error)

        return Response({
            "success": False,
            "message": str(error)
        }, status=status.HTTP_400_BAD_REQUEST)

    except RequestException as error:
        logger.exception("External API request failed: %s", error)

        return Response({
            "success": False,
            "message": str(error)
        }, status=status.HTTP_502_BAD_GATEWAY)

    except Exception as error:
        logger.exception("Unexpected route analysis error: %s", error)

        return Response({
            "success": False,
            "message": str(error)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
def weather_forecast(request):
    data = request.data
    checkpoints = data.get("checkpoints")
    load_weight = data.get("load_weight")
    departure_time = data.get("departure_time")

    if not isinstance(checkpoints, list) or len(checkpoints) == 0:
        return Response({
            "success": False,
            "message": "At least one checkpoint is required."
        }, status=status.HTTP_400_BAD_REQUEST)

    if len(checkpoints) > 100:
        return Response({
            "success": False,
            "message": "A maximum of 100 checkpoints is allowed."
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        load_weight = float(load_weight)

        if load_weight < 0:
            raise ValueError("Load weight cannot be negative.")

        if not departure_time:
            raise ValueError("Trip departure time is required.")

        selected_departure = datetime.fromisoformat(
            departure_time.replace("Z", "+00:00")
        )

        weather_locations = []

        for checkpoint in checkpoints:
            latitude = float(checkpoint["latitude"])
            longitude = float(checkpoint["longitude"])

            if not -90 <= latitude <= 90:
                raise ValueError("Invalid checkpoint latitude.")

            if not -180 <= longitude <= 180:
                raise ValueError("Invalid checkpoint longitude.")

            weather_locations.append({
                "latitude": latitude,
                "longitude": longitude,
            })

        weather_forecasts = get_weather_forecasts(
            weather_locations
        )

        if not weather_forecasts:
            raise ValueError("Weather forecast data is unavailable.")

        origin_timezone_name = (
            weather_forecasts[0].get("timezone") or "UTC"
        )

        try:
            origin_timezone = ZoneInfo(origin_timezone_name)
        except (ZoneInfoNotFoundError, TypeError):
            origin_timezone = UTC_TIMEZONE
            origin_timezone_name = "UTC"

        if selected_departure.tzinfo is None:
            selected_departure = selected_departure.replace(
                tzinfo=origin_timezone
            )

        selected_departure = selected_departure.astimezone(
            origin_timezone
        )

        forecast_results = []

        for checkpoint, weather_data in zip(
            checkpoints,
            weather_forecasts
        ):
            latitude = float(checkpoint["latitude"])
            longitude = float(checkpoint["longitude"])

            checkpoint_timezone_name = (
                weather_data.get("timezone") or "UTC"
            )

            try:
                checkpoint_timezone = ZoneInfo(
                    checkpoint_timezone_name
                )
            except (ZoneInfoNotFoundError, TypeError):
                checkpoint_timezone = UTC_TIMEZONE
                checkpoint_timezone_name = "UTC"

            local_departure = selected_departure.astimezone(
                checkpoint_timezone
            )

            departure_hour = local_departure.replace(
                minute=0,
                second=0,
                microsecond=0
            )

            hourly_data = weather_data["forecast"]

            start_index = None

            for index, item in enumerate(hourly_data):
                forecast_datetime = datetime.fromisoformat(
                    item["time"].replace("Z", "+00:00")
                )

                if forecast_datetime.tzinfo is None:
                    forecast_datetime = forecast_datetime.replace(
                        tzinfo=checkpoint_timezone
                    )
                else:
                    forecast_datetime = forecast_datetime.astimezone(
                        checkpoint_timezone
                    )

                if forecast_datetime >= departure_hour:
                    start_index = index
                    break

            if start_index is None:
                logger.error(
                    "Weather forecast start time unavailable | "
                    "Checkpoint: %s | Latitude: %s | Longitude: %s | "
                    "Source: %s | Timezone: %s | "
                    "Departure: %s | Forecast records: %s",
                    checkpoint.get("checkpoint_number"),
                    latitude,
                    longitude,
                    weather_data.get("source", "Unknown"),
                    checkpoint_timezone_name,
                    departure_hour.isoformat(),
                    len(hourly_data)
                )

                raise ValueError(
                    "Weather forecast is unavailable for the selected departure time."
                )

            hourly_forecasts = hourly_data[
                start_index:start_index + 49
            ]

            if len(hourly_forecasts) < 49:
                first_forecast = (
                    hourly_data[0].get("time")
                    if hourly_data else None
                )

                last_forecast = (
                    hourly_data[-1].get("time")
                    if hourly_data else None
                )

                logger.error(
                    "48-hour Forecast Validation Failed | "
                    "Checkpoint: %s | Latitude: %s | Longitude: %s | "
                    "Source: %s | Timezone: %s | "
                    "Expected: 49 | Found: %s | "
                    "Start Index: %s | Total Records: %s | "
                    "Departure: %s | First Forecast: %s | "
                    "Last Forecast: %s",
                    checkpoint.get("checkpoint_number"),
                    latitude,
                    longitude,
                    weather_data.get("source", "Unknown"),
                    checkpoint_timezone_name,
                    len(hourly_forecasts),
                    start_index,
                    len(hourly_data),
                    departure_hour.isoformat(),
                    first_forecast,
                    last_forecast
                )

                raise ValueError(
                    "The complete 48-hour forecast is unavailable for the selected departure time."
                )

            checkpoint_forecast = []

            for forecast in hourly_forecasts:
                forecast_datetime = datetime.fromisoformat(
                    forecast["time"].replace("Z", "+00:00")
                )

                if forecast_datetime.tzinfo is None:
                    forecast_datetime = forecast_datetime.replace(
                        tzinfo=checkpoint_timezone
                    )
                else:
                    forecast_datetime = forecast_datetime.astimezone(
                        checkpoint_timezone
                    )

                weather = {
                    "wind_speed": forecast["wind_speed"],
                    "rainfall": forecast["rainfall"],
                    "snowfall": forecast["snowfall"],
                }

                risk = calculate_weather_risk(
                    weather,
                    load_weight
                )

                checkpoint_forecast.append({
                    **forecast,
                    "time": forecast_datetime.isoformat(),
                    "overall_risk": risk["overall_risk"],
                    "risk_details": risk["risk_details"],
                })

            forecast_results.append({
                "checkpoint_number": checkpoint.get(
                    "checkpoint_number"
                ),
                "distance_miles": checkpoint.get(
                    "distance_miles"
                ),
                "latitude": latitude,
                "longitude": longitude,
                "timezone": checkpoint_timezone_name,
                "forecast": checkpoint_forecast,
            })

        return Response({
            "success": True,
            "message": "48-hour departure-based weather forecast loaded successfully.",
            "load_weight": load_weight,
            "forecast_hours": 49,
            "departure_time": selected_departure.isoformat(),
            "origin_timezone": origin_timezone_name,
            "data": forecast_results,
        })

    except (ValueError, TypeError, KeyError) as error:
        return Response({
            "success": False,
            "message": str(error) or "Invalid forecast request."
        }, status=status.HTTP_400_BAD_REQUEST)

    except RequestException as error:
        logger.exception("Weather API request failed: %s", error)

        return Response({
            "success": False,
            "message": "Unable to retrieve weather forecast data."
        }, status=status.HTTP_502_BAD_GATEWAY)

    except Exception as error:
        logger.exception("Unexpected weather forecast error: %s", error)

        return Response({
            "success": False,
            "message": "An unexpected error occurred while loading the forecast."
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)