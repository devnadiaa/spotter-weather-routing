import os
from datetime import datetime

import requests
from dotenv import load_dotenv


load_dotenv()

TOMTOM_API_KEY = os.getenv("TOMTOM_API_KEY")

BASE_URL = "https://api.tomtom.com"


def geocode_location(location):
    if not TOMTOM_API_KEY:
        raise ValueError("TomTom API key is missing.")

    aliases = {
        "chattogram": "Chittagong",
    }

    search_location = location.strip()
    city_name = search_location.split(",")[0].strip().lower()

    if city_name in aliases:
        search_location = search_location.replace(
            search_location.split(",")[0].strip(),
            aliases[city_name],
            1
        )

    url = (
        f"{BASE_URL}/search/2/search/"
        f"{requests.utils.quote(search_location)}.json"
    )

    response = requests.get(
        url,
        params={
            "key": TOMTOM_API_KEY,
            "idxSet": "Geo",
            "entityTypeSet": "Municipality",
            "limit": 10,
            "typeahead": "false",
        },
        timeout=20,
    )

    response.raise_for_status()

    results = response.json().get("results", [])

    if not results:
        raise ValueError(f"City not found: {location}")

    result = results[0]
    position = result["position"]

    return {
        "lat": position["lat"],
        "lon": position["lon"],
        "address": result["address"]["freeformAddress"],
    }


def normalize_departure_time(departure_time):
    if not departure_time:
        return None

    try:
        parsed_time = datetime.fromisoformat(
            departure_time.replace("Z", "+00:00")
        )

        if parsed_time.tzinfo is None:
            return parsed_time.strftime("%Y-%m-%dT%H:%M:%S")

        return parsed_time.isoformat(timespec="seconds")

    except ValueError:
        raise ValueError(
            "Invalid departure date and time. Please select a valid date and time."
        )


def get_truck_routes(origin, destination, departure_time=None):
    start = geocode_location(origin)
    end = geocode_location(destination)

    if (
        start["lat"] == end["lat"]
        and start["lon"] == end["lon"]
    ):
        raise ValueError(
            "Origin and destination cannot be the same location."
        )

    locations = (
        f"{start['lat']},{start['lon']}:"
        f"{end['lat']},{end['lon']}"
    )

    url = (
        f"{BASE_URL}/routing/1/calculateRoute/"
        f"{locations}/json"
    )

    params = {
        "key": TOMTOM_API_KEY,
        "travelMode": "truck",
        "maxAlternatives": 2,
        "routeType": "fastest",
        "traffic": "true",
        "routeRepresentation": "polyline",
    }

    normalized_time = normalize_departure_time(departure_time)

    if normalized_time:
        params["departAt"] = normalized_time

    response = requests.get(
        url,
        params=params,
        timeout=60,
    )

    if response.ok is False:
        raise requests.HTTPError(
            f"TomTom Routing API error ({response.status_code}): "
            f"{response.text[:1000]}",
            response=response
        )

    route_data = response.json()

    routes = []

    for index, route in enumerate(route_data.get("routes", [])):
        summary = route["summary"]

        points = []

        for leg in route.get("legs", []):
            for point in leg.get("points", []):
                points.append({
                    "lat": point["latitude"],
                    "lon": point["longitude"],
                })

        routes.append({
            "route_id": index + 1,
            "route_name": f"Route {index + 1}",
            "distance_meters": summary["lengthInMeters"],
            "distance_km": round(
                summary["lengthInMeters"] / 1000, 2
            ),
            "travel_time_seconds": summary["travelTimeInSeconds"],
            "travel_time_minutes": round(
                summary["travelTimeInSeconds"] / 60
            ),
            "traffic_delay_seconds": summary.get(
                "trafficDelayInSeconds", 0
            ),
            "points": points,
        })

    if not routes:
        raise ValueError("TomTom could not find a truck route.")

    return {
        "origin": start,
        "destination": end,
        "total_routes": len(routes),
        "routes": routes,
    }