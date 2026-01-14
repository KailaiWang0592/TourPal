/**
 * MCP Tools - Direct tool implementations for Google Places API
 * These can be called directly or via MCP protocol
 */

import { Client } from '@googlemaps/google-maps-services-js';

const placesClient = new Client({});

export interface ToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  apiRequest?: {
    method: string;
    url: string;
    params?: any;
    headers?: any;
  };
  apiResponse?: any; // Raw API response
}

/**
 * Execute a tool call directly (for in-process use)
 */
export async function executeTool(toolCall: ToolCall): Promise<ToolResult> {
  const { name, arguments: args } = toolCall;

  try {
    switch (name) {
      case 'search_nearby_places': {
        const { latitude, longitude, radius = 500, maxResults = 10 } = args;

        const requestParams = {
          location: { lat: latitude, lng: longitude },
          radius: radius,
          key: process.env.GOOGLE_MAPS_API_KEY!,
        };

        const response = await placesClient.placesNearby({
          params: requestParams,
        });

        const results = response.data.results.slice(0, maxResults).map((place) => ({
          place_id: place.place_id,
          name: place.name,
          types: place.types,
          rating: place.rating,
          user_ratings_total: place.user_ratings_total,
          vicinity: place.vicinity,
          geometry: place.geometry,
        }));

        return {
          success: true,
          data: {
            results,
            count: results.length,
          },
          apiRequest: {
            method: 'GET',
            url: 'https://maps.googleapis.com/maps/api/place/nearbysearch/json',
            params: {
              ...requestParams,
              key: '[REDACTED]', // Don't expose API key in logs
            },
          },
          apiResponse: response.data, // Full raw API response
        };
      }

      case 'get_place_details': {
        const { placeId } = args;

        const requestParams = {
          place_id: placeId,
          key: process.env.GOOGLE_MAPS_API_KEY!,
          fields: [
            'name',
            'formatted_address',
            'geometry',
            'rating',
            'user_ratings_total',
            'types',
            'photos',
            'reviews',
            'website',
            'international_phone_number',
            'opening_hours',
            'editorial_summary',
          ],
        };

        const response = await placesClient.placeDetails({
          params: requestParams,
        });

        return {
          success: true,
          data: response.data.result,
          apiRequest: {
            method: 'GET',
            url: 'https://maps.googleapis.com/maps/api/place/details/json',
            params: {
              ...requestParams,
              key: '[REDACTED]', // Don't expose API key in logs
            },
          },
          apiResponse: response.data, // Full raw API response
        };
      }

      case 'web_search': {
        const { query, numResults = 3 } = args; // Keep it simple, default to 3 results

        if (!process.env.SERP_API_KEY) {
          return {
            success: false,
            error: 'SERP_API_KEY not configured',
          };
        }

        // Simple SERP API call - Google search
        const serpUrl = 'https://serpapi.com/search.json';
        const params = new URLSearchParams({
          q: query,
          api_key: process.env.SERP_API_KEY,
          num: numResults.toString(), // Limit results to save tokens
          engine: 'google',
        });

        const fullUrl = `${serpUrl}?${params.toString()}`;
        const response = await fetch(fullUrl);
        const data = await response.json();

        if (!response.ok) {
          return {
            success: false,
            error: data.error || 'SERP API request failed',
            apiRequest: {
              method: 'GET',
              url: serpUrl,
              params: {
                q: query,
                api_key: '[REDACTED]',
                num: numResults.toString(),
                engine: 'google',
              },
            },
            apiResponse: data,
          };
        }

        // Extract simple, concise results
        const results = (data.organic_results || []).slice(0, numResults).map((result: any) => ({
          title: result.title,
          snippet: result.snippet,
          link: result.link,
        }));

        return {
          success: true,
          data: {
            query,
            results,
            count: results.length,
          },
          apiRequest: {
            method: 'GET',
            url: serpUrl,
            params: {
              q: query,
              api_key: '[REDACTED]',
              num: numResults.toString(),
              engine: 'google',
            },
          },
          apiResponse: data, // Full raw API response
        };
      }

      default:
        return {
          success: false,
          error: `Unknown tool: ${name}`,
        };
    }
  } catch (error: any) {
    console.error(`Error executing tool ${name}:`, error);
    return {
      success: false,
      error: error.message || 'Unknown error executing tool',
    };
  }
}

/**
 * Get tool definitions for Gemini function calling
 */
export function getGeminiFunctionDeclarations() {
  return [
    {
      name: 'search_nearby_places',
      description:
        'Search for nearby places, landmarks, or points of interest within a specified radius. Use this to identify what landmarks or attractions are near a location.',
      parameters: {
        type: 'object',
        properties: {
          latitude: {
            type: 'number',
            description: 'Latitude of the location to search around',
          },
          longitude: {
            type: 'number',
            description: 'Longitude of the location to search around',
          },
          radius: {
            type: 'number',
            description: 'Search radius in meters (default: 500)',
            default: 500,
          },
          maxResults: {
            type: 'number',
            description: 'Maximum number of results to return (default: 10)',
            default: 10,
          },
        },
        required: ['latitude', 'longitude'],
      },
    },
    {
      name: 'get_place_details',
      description:
        'Get detailed information about a specific place by its place_id. Use this to get comprehensive information about a landmark or attraction.',
      parameters: {
        type: 'object',
        properties: {
          placeId: {
            type: 'string',
            description: 'The Google Places place_id of the location',
          },
        },
        required: ['placeId'],
      },
    },
    {
      name: 'web_search',
      description:
        'Perform a quick web search to get additional context about a landmark, place, or topic. Use this AFTER identifying a place to get recent information, interesting facts, or historical details. Keep queries concise and specific.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description:
              'Concise search query (e.g., "Empire State Building history", "Statue of Liberty facts")',
          },
          numResults: {
            type: 'number',
            description: 'Number of results to return (default: 3, keep low to save tokens)',
            default: 3,
          },
        },
        required: ['query'],
      },
    },
  ];
}

