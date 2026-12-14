RISK_LEVELS = {
    "Low": 1,
    "Moderate": 2,
    "High": 3,
    "Severe": 4,
    "No Travel": 5,
}


def get_wind_risk(wind_speed, load_weight):
    if wind_speed >= 55:
        return "No Travel"

    if wind_speed >= 45:
        if load_weight > 30000:
            return "No Travel"
        return "Severe"

    if wind_speed >= 35:
        if load_weight > 40000:
            return "Severe"
        return "High"

    if wind_speed >= 25:
        return "Moderate"

    return "Low"


def get_rain_risk(rainfall):
    if rainfall > 1.00:
        return "No Travel"

    if rainfall >= 0.50:
        return "Severe"

    if rainfall >= 0.25:
        return "High"

    if rainfall >= 0.10:
        return "Moderate"

    return "Low"


def get_snow_risk(snowfall):
    if snowfall > 3.00:
        return "No Travel"

    if snowfall >= 2.00:
        return "Severe"

    if snowfall >= 1.00:
        return "High"

    if snowfall >= 0.50:
        return "Moderate"

    return "Low"


def calculate_weather_risk(weather, load_weight):
    wind_risk = get_wind_risk(
        weather["wind_speed"],
        load_weight
    )

    rain_risk = get_rain_risk(
        weather["rainfall"]
    )

    snow_risk = get_snow_risk(
        weather["snowfall"]
    )

    risks = {
        "wind": wind_risk,
        "rainfall": rain_risk,
        "snowfall": snow_risk,
    }

    overall_risk = max(
        risks.values(),
        key=lambda risk: RISK_LEVELS[risk]
    )

    return {
        "overall_risk": overall_risk,
        "risk_details": risks,
        "load_weight": load_weight,
    }