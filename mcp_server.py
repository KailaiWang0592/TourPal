"""
FastMCP Server for TourPal
Provides Google Places API tools for agentic AI interactions
"""

from fastmcp import FastMCP
from fastmcp.context import Context
import requests
import os
from typing import Optional, Dict, Any, List

# Initialize the MCP server
mcp = FastMCP("TourPal MCP Server")

# Get API key from environment
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")

@mcp.tool()
async def search_nearby_places(
    latitude: float,
    longitude: float,
    radius: int = 500,
    max_results: int = 10,
    ctx: Context = None
) -> Dict[str, Any]:
    """
    Search for nearby places, landmarks, or points of interest within a specified radius.
    Use this to identify what landmarks or attractions are near a location.
    
    Args:
        latitude: Latitude of the location to search around
        longitude: Longitude of the location to search around
        radius: Search radius in meters (default: 500)
        max_results: Maximum number of results to return (default: 10)
    
    Returns:
        Dictionary with results containing place information
    """
    if not GOOGLE_MAPS_API_KEY:
        return {"error": "GOOGLE_MAPS_API_KEY environment variable is not set"}
    
    try:
        url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
        params = {
            "location": f"{latitude},{longitude}",
            "radius": radius,
            "key": GOOGLE_MAPS_API_KEY
        }
        
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        if data.get("status") != "OK":
            return {"error": f"Places API error: {data.get('status')}", "results": []}
        
        results = data.get("results", [])[:max_results]
        
        formatted_results = []
        for place in results:
            formatted_results.append({
                "place_id": place.get("place_id"),
                "name": place.get("name"),
                "types": place.get("types", []),
                "rating": place.get("rating"),
                "user_ratings_total": place.get("user_ratings_total"),
                "vicinity": place.get("vicinity"),
                "geometry": place.get("geometry", {})
            })
        
        return {
            "success": True,
            "results": formatted_results,
            "count": len(formatted_results)
        }
    except Exception as e:
        return {"error": str(e), "success": False}


@mcp.tool()
async def get_place_details(
    place_id: str,
    ctx: Context = None
) -> Dict[str, Any]:
    """
    Get detailed information about a specific place by its place_id.
    Use this to get comprehensive information about a landmark or attraction.
    
    Args:
        place_id: The Google Places place_id of the location
    
    Returns:
        Dictionary with detailed place information
    """
    if not GOOGLE_MAPS_API_KEY:
        return {"error": "GOOGLE_MAPS_API_KEY environment variable is not set"}
    
    try:
        url = "https://maps.googleapis.com/maps/api/place/details/json"
        params = {
            "place_id": place_id,
            "fields": "name,formatted_address,geometry,rating,user_ratings_total,types,photos,reviews,website,international_phone_number,opening_hours,editorial_summary",
            "key": GOOGLE_MAPS_API_KEY
        }
        
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        if data.get("status") != "OK":
            return {"error": f"Places API error: {data.get('status')}", "success": False}
        
        return {
            "success": True,
            "data": data.get("result", {})
        }
    except Exception as e:
        return {"error": str(e), "success": False}


@mcp.tool()
async def search_places_by_text(
    query: str,
    location: Optional[Dict[str, float]] = None,
    ctx: Context = None
) -> Dict[str, Any]:
    """
    Search for places by text query. Use this when you need to find a specific place or landmark by name.
    
    Args:
        query: Text query to search for (e.g., "Empire State Building", "Statue of Liberty")
        location: Optional location bias for the search (dict with 'lat' and 'lng' keys)
    
    Returns:
        Dictionary with search results
    """
    if not GOOGLE_MAPS_API_KEY:
        return {"error": "GOOGLE_MAPS_API_KEY environment variable is not set"}
    
    try:
        url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
        params = {
            "query": query,
            "key": GOOGLE_MAPS_API_KEY
        }
        
        if location:
            params["location"] = f"{location.get('lat')},{location.get('lng')}"
            params["radius"] = 5000  # 5km radius for text search
        
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        if data.get("status") != "OK":
            return {"error": f"Places API error: {data.get('status')}", "success": False}
        
        results = data.get("results", [])[:5]  # Limit to 5 results
        
        formatted_results = []
        for place in results:
            formatted_results.append({
                "place_id": place.get("place_id"),
                "name": place.get("name"),
                "types": place.get("types", []),
                "rating": place.get("rating"),
                "user_ratings_total": place.get("user_ratings_total"),
                "formatted_address": place.get("formatted_address"),
                "geometry": place.get("geometry", {})
            })
        
        return {
            "success": True,
            "results": formatted_results,
            "count": len(formatted_results)
        }
    except Exception as e:
        return {"error": str(e), "success": False}


if __name__ == "__main__":
    # Run the MCP server
    mcp.run()

