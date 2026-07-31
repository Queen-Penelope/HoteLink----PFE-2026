import os
import json
import requests
from datetime import datetime, timedelta
from groq import Groq
from fastmcp import FastMCP
from dotenv import load_dotenv  # ← add this

load_dotenv()
groq_client = Groq(api_key=os.environ.get("GROQ_API_KEY_WEATHER"))

OPEN_METEO_GEOCODE = "https://geocoding-api.open-meteo.com/v1/search"
OPEN_METEO_FORECAST = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_ARCHIVE = "https://archive-api.open-meteo.com/v1/archive"
DAILY_FIELDS = "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weathercode"

mcp = FastMCP("HotelWeatherServer")


# ── Weather helpers ──────────────────────────────────────────────────

def get_coordinates(city, country):
    res = requests.get(OPEN_METEO_GEOCODE, params={"name": city, "count": 1, "country": country})
    data = res.json()
    results = data.get("results")
    if not results:
        res = requests.get(OPEN_METEO_GEOCODE, params={"name": city, "count": 1})
        data = res.json()
        results = data.get("results")
    if not results:
        return None
    return results[0]["latitude"], results[0]["longitude"]


def get_live_forecast(lat, lon, check_in, check_out):
    try:
        res = requests.get(OPEN_METEO_FORECAST, params={
            "latitude": lat, "longitude": lon,
            "daily": DAILY_FIELDS, "timezone": "auto",
            "start_date": check_in, "end_date": check_out,
        })
        return res.json().get("daily")
    except Exception:
        return None


def get_climate_average(lat, lon, check_in, check_out):
    check_in_date = datetime.strptime(check_in, "%Y-%m-%d")
    check_out_date = datetime.strptime(check_out, "%Y-%m-%d")
    day_count = max(1, (check_out_date - check_in_date).days)
    stay_days = [(check_in_date + timedelta(days=i)) for i in range(day_count)]
    current_year = datetime.now().year
    yearly_results = []

    for years_back in range(1, 6):
        year = current_year - years_back
        try:
            start = stay_days[0].replace(year=year).strftime("%Y-%m-%d")
            end = stay_days[-1].replace(year=year).strftime("%Y-%m-%d")
        except ValueError:
            continue
        try:
            res = requests.get(OPEN_METEO_ARCHIVE, params={
                "latitude": lat, "longitude": lon,
                "daily": DAILY_FIELDS, "timezone": "auto",
                "start_date": start, "end_date": end,
            })
            data = res.json().get("daily")
            if data and len(data.get("time", [])) == day_count:
                yearly_results.append(data)
        except Exception:
            continue

    if not yearly_results:
        return None

    def avg(values):
        values = [v for v in values if v is not None]
        return sum(values) / len(values) if values else 0

    def most_common(values):
        values = [v for v in values if v is not None]
        if not values:
            return 0
        return max(set(values), key=values.count)

    time_arr, t_max, t_min, precip, codes = [], [], [], [], []
    for i in range(day_count):
        d = stay_days[i]
        time_arr.append(d.strftime("%Y-%m-%d"))
        t_max.append(avg([r["temperature_2m_max"][i] for r in yearly_results]))
        t_min.append(avg([r["temperature_2m_min"][i] for r in yearly_results]))
        precip.append(avg([r.get("precipitation_probability_max", [None])[i] for r in yearly_results]))
        codes.append(most_common([r["weathercode"][i] for r in yearly_results]))

    return {
        "time": time_arr,
        "temperature_2m_max": t_max,
        "temperature_2m_min": t_min,
        "precipitation_probability_max": precip,
        "weathercode": codes,
    }


# ── Real MCP Tool ────────────────────────────────────────────────────

@mcp.tool
def get_weather(city: str, country: str, check_in: str, check_out: str) -> dict:
    """
    Get weather forecast or historical climate average for a city
    during the given stay dates (YYYY-MM-DD). Uses Open-Meteo (free, no API key).
    """
    coords = get_coordinates(city, country)
    if not coords:
        return {"error": f"Could not find coordinates for {city}, {country}"}

    lat, lon = coords
    days_from_now = (datetime.strptime(check_in, "%Y-%m-%d") - datetime.now()).days

    if days_from_now <= 15:
        daily = get_live_forecast(lat, lon, check_in, check_out)
        source = "forecast"
    else:
        daily = get_climate_average(lat, lon, check_in, check_out)
        source = "climate_average"

    if not daily:
        return {"error": f"No weather data available for {city}"}

    t_max = daily["temperature_2m_max"]
    t_min = daily["temperature_2m_min"]
    precip = [v for v in daily["precipitation_probability_max"] if v is not None]

    return {
        "city": city,
        "country": country,
        "source": source,
        "avg_temp_max": round(sum(t_max) / len(t_max), 1),
        "avg_temp_min": round(sum(t_min) / len(t_min), 1),
        "avg_precipitation_probability": round(sum(precip) / len(precip), 1) if precip else 0,
        "weathercodes": daily["weathercode"],
    }


# ── Smart search (called by app.py, uses MCP client internally) ──────

async def smart_search(query, check_in, check_out, hotels):
    from fastmcp import Client
    from fastmcp.client.transports import StreamableHttpTransport

    valid_hotels = [h for h in hotels if h.get("city") and h.get("country")]

    hotel_list_str = "\n".join(
        f"- id:{h['id']} | {h['name']} | {h.get('city', 'N/A')}, {h.get('country', 'N/A')} | environment: {h.get('environment', 'N/A')}"
        for h in valid_hotels
    )

    system_prompt = (
    f"You are a hotel recommendation assistant. The user wants to book a stay from "
    f"{check_in} to {check_out}. "
    f"STRICT RULES:\n"
    f"1. If the user's request is unclear or gibberish, return {{\"results\": []}} immediately.\n"
    f"2. You MUST call get_weather for each candidate city before recommending it.\n"
    f"3. After getting weather data, you MUST cross-check it against the user's request:\n"
    f"   - User wants SUN/no rain → only recommend hotels where avg_precipitation_probability < 30\n"
    f"   - User wants RAIN/cold → only recommend hotels where avg_precipitation_probability > 50\n"
    f"   - User wants WARM → only recommend hotels where avg_temp_max > 25\n"
    f"   - User wants COLD → only recommend hotels where avg_temp_max < 15\n"
    f"4. If NO hotel matches the weather criteria, return {{\"results\": []}}. Do NOT recommend hotels that contradict the user's request.\n"
    f"5. Never recommend a hotel just because of its environment type — only real weather data counts.\n\n"
    f"Respond ONLY with valid JSON, no other text:\n"
    f'{{"results": [{{"hotelId": <id>, "reason": "<short reason in French, max 20 words>"}}]}}\n\n'
    f"Include at most 6 hotels, ordered best match first."
)
 
    user_prompt = f'User request: "{query}"\n\nCandidate hotels:\n{hotel_list_str}'

    # ── Build Groq tool definition pointing to our MCP tool ──
    WEATHER_TOOL = {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "Get weather forecast for a city during the stay dates.",
            "parameters": {
                "type": "object",
                "properties": {
                    "city":     {"type": "string"},
                    "country":  {"type": "string"},
                    "check_in": {"type": "string", "description": "YYYY-MM-DD"},
                    "check_out":{"type": "string", "description": "YYYY-MM-DD"},
                },
                "required": ["city", "country", "check_in", "check_out"],
            },
        },
    }

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user",   "content": user_prompt},
    ]

    # ── Call MCP server as a real MCP client ──
    transport = StreamableHttpTransport(url="http://localhost:5001/mcp")

    async with Client(transport) as mcp_client:
        max_rounds = 6
        for _ in range(max_rounds):
            response = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=messages,
                tools=[WEATHER_TOOL],
                tool_choice="auto",
                temperature=0.3,
            )

            choice = response.choices[0].message

            if not choice.tool_calls:
                content = choice.content.strip()
                try:
                    if content.startswith("```"):
                        content = content.strip("`")
                        if content.startswith("json"):
                            content = content[4:]
                    return json.loads(content)
                except json.JSONDecodeError:
                    return {"results": [], "error": "Failed to parse model response", "raw": content}

            messages.append({
                "role": "assistant",
                "content": choice.content or "",
                "tool_calls": [
                    {
                        "id": tc.id,
                        "type": "function",
                        "function": {"name": tc.function.name, "arguments": tc.function.arguments},
                    }
                    for tc in choice.tool_calls
                ],
            })

            for tc in choice.tool_calls:
                try:
                    args = json.loads(tc.function.arguments)
                except json.JSONDecodeError:
                    args = {}

                if tc.function.name == "get_weather":
                    # ✅ Call via real MCP protocol
                    mcp_result = await mcp_client.call_tool("get_weather", {
                        "city":      args.get("city", ""),
                        "country":   args.get("country", ""),
                        "check_in":  check_in,
                        "check_out": check_out,
                    })
                    result = mcp_result.content[0].text if mcp_result and mcp_result.content else {}

                    if isinstance(result, str):
                        try:
                            result = json.loads(result)
                        except Exception:
                            pass
                else:
                    result = {"error": f"Unknown tool {tc.function.name}"}

                messages.append({
                    "role": "tool",
                    "tool_call_id": tc.id,
                    "content": json.dumps(result),
                })

    return {"results": [], "error": "Max tool-call rounds exceeded"}


if __name__ == "__main__":
    print("🚀 MCP Weather Server running on http://localhost:5001/mcp")
    mcp.run(transport="streamable-http", host="0.0.0.0", port=5001)