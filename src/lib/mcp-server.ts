/**
 * MCP Server for TourPal
 * Provides Google Places API tools via Model Context Protocol
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { Client } from '@googlemaps/google-maps-services-js';

const placesClient = new Client({});

/**
 * Create and configure the MCP server
 */
export async function createMCPServer() {
  const server = new Server(
    {
      name: 'tourpal-places-mcp',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // List available tools
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'search_nearby_places',
          description:
            'Search for nearby places, landmarks, or points of interest within a specified radius. Use this to identify what landmarks or attractions are near a location.',
          inputSchema: {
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
          inputSchema: {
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
          inputSchema: {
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
      ],
    };
  });

  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case 'search_nearby_places': {
          const { latitude, longitude, radius = 500, maxResults = 10 } = args as any;

          const response = await placesClient.placesNearby({
            params: {
              location: { lat: latitude, lng: longitude },
              radius: radius,
              key: process.env.GOOGLE_MAPS_API_KEY!,
            },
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
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    results,
                    count: results.length,
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }

        case 'get_place_details': {
          const { placeId } = args as any;

          const response = await placesClient.placeDetails({
            params: {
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
            },
          });

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(response.data.result, null, 2),
              },
            ],
          };
        }

        case 'web_search': {
          const { query, numResults = 3 } = args as any;

          if (!process.env.SERP_API_KEY) {
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({ error: 'SERP_API_KEY not configured' }),
                },
              ],
              isError: true,
            };
          }

          // Simple SERP API call - Google search
          const serpUrl = 'https://serpapi.com/search.json';
          const params = new URLSearchParams({
            q: query,
            api_key: process.env.SERP_API_KEY,
            num: numResults.toString(),
            engine: 'google',
          });

          const response = await fetch(`${serpUrl}?${params.toString()}`);
          const data = await response.json();

          if (!response.ok) {
            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({ error: data.error || 'SERP API request failed' }),
                },
              ],
              isError: true,
            };
          }

          // Extract simple, concise results
          const results = (data.organic_results || []).slice(0, numResults).map((result: any) => ({
            title: result.title,
            snippet: result.snippet,
            link: result.link,
          }));

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    query,
                    results,
                    count: results.length,
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }

        default:
          return {
            content: [
              {
                type: 'text',
                text: `Unknown tool: ${name}`,
              },
            ],
            isError: true,
          };
      }
    } catch (error: any) {
      console.error(`Error executing tool ${name}:`, error);
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message || 'Unknown error executing tool'}`,
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

/**
 * Start the MCP server (for standalone use)
 */
export async function startMCPServer() {
  const server = await createMCPServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('TourPal MCP Server running on stdio');
}
