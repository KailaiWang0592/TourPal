import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { 
  getGeminiFunctionDeclarations, 
  executeTool,
  ToolCall,
  ToolResult 
} from '@/lib/mcp-tools';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

interface AgentStep {
  type: 'reasoning' | 'tool_call' | 'tool_result' | 'final_response';
  content: any;
  timestamp: string;
}

export async function POST(request: Request) {
  const agentSteps: AgentStep[] = [];
  
  try {
    const body = await request.json();
    const { image, location } = body;

    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      tools: [{ functionDeclarations: getGeminiFunctionDeclarations() }],
    });

    const base64Image = image.split(',')[1];

    // Initial prompt for the agent
    let systemPrompt = `You are an expert AI tour guide with access to Google Places API tools. 
Your task is to analyze a photograph and provide fascinating, detailed information about what's in it.

You have access to these tools:
1. search_nearby_places - Find landmarks and attractions near a location (REQUIRED if location is provided and you see a landmark)
2. get_place_details - Get detailed information about a specific place
3. web_search - Perform a quick web search for additional context (REQUIRED after identifying a landmark)

CRITICAL REQUIREMENT: If you determine that the image shows an actual landmark, building, or notable location:
- You MUST call search_nearby_places (if location coordinates are provided) OR get_place_details (if you know the place_id)
- You MUST also call web_search to get additional context, history, and interesting facts
- BOTH tools are REQUIRED - do not skip either one

Your workflow:
1. First, analyze the image to understand what you're looking at
2. If you see a landmark, building, or notable place:
   a. If location is provided: Call search_nearby_places to identify the landmark
   b. Then ALWAYS call web_search with a query about the landmark (e.g., "[Landmark Name] history" or "[Landmark Name] facts")
3. Once you have information from BOTH Google Places API and web search, provide a comprehensive 2-3 paragraph tour guide explanation

IMPORTANT: When you have gathered all the information you need, your final response MUST be a direct, engaging tour guide explanation about the landmark or place shown in the image. Do NOT say things like "I have already provided" or "I believe I have fulfilled". Instead, directly write the tour guide explanation as if you are speaking to a tourist standing in front of this landmark.

Be engaging, conversational, and share interesting historical or architectural details that tourists often miss.`;

    if (location) {
      systemPrompt += `\n\nPhoto location: ${location.lat}, ${location.lng}`;
    }

    agentSteps.push({
      type: 'reasoning',
      content: 'Starting agentic analysis. Agent will analyze the image and decide which tools to call.',
      timestamp: new Date().toISOString(),
    });

    // Start the conversation with the image
    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [
            { text: systemPrompt },
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Image,
              },
            },
          ],
        },
      ],
    });

    let finalResponse = '';
    let toolCalls: Array<{ call: ToolCall; result: ToolResult }> = [];
    const maxIterations = 5; // Prevent infinite loops
    let iteration = 0;

    // Helper function to check if both required tools have been called
    const hasCalledPlacesAPI = () => {
      return toolCalls.some(tc => 
        tc.call.name === 'search_nearby_places' || tc.call.name === 'get_place_details'
      );
    };
    
    const hasCalledWebSearch = () => {
      return toolCalls.some(tc => tc.call.name === 'web_search');
    };

    // Agentic loop: let the agent call tools and reason
    while (iteration < maxIterations) {
      iteration++;
      
      // Check if we need to enforce calling both tools
      const placesCalled = hasCalledPlacesAPI();
      const webSearchCalled = hasCalledWebSearch();
      
      // Different message based on tool call status
      let continueMessage: string;
      if (toolCalls.length === 0) {
        // First iteration - analyze and identify landmark
        continueMessage = 'Analyze the image. If you see a landmark, building, or notable location, you MUST call both search_nearby_places (if location is provided) AND web_search. Both tools are required when a landmark is detected.';
      } else if (placesCalled && !webSearchCalled) {
        // Places API called but web search missing - enforce it
        continueMessage = 'You have identified a landmark using Google Places API. Now you MUST also call web_search to get additional context, history, and interesting facts about this landmark. This is required.';
      } else if (!placesCalled && webSearchCalled) {
        // Web search called but Places API missing - enforce it
        if (location) {
          continueMessage = 'You have called web_search, but you also MUST call search_nearby_places to identify the landmark using the provided location. Both tools are required.';
        } else {
          continueMessage = 'You have called web_search, but you should also try to identify the place using get_place_details if you have a place_id, or search_nearby_places if you can determine coordinates.';
        }
      } else if (placesCalled && webSearchCalled) {
        // Both called - provide final explanation
        continueMessage = 'You have gathered information from both Google Places API and web search. Now provide your final tour guide explanation about the landmark or place in the image. Write a direct, engaging 2-3 paragraph explanation as if you are speaking to a tourist. Do not reference that you have already provided information - just write the explanation directly.';
      } else {
        // No tools called yet - continue analysis
        continueMessage = 'Continue your analysis. If you see a landmark or notable place, you MUST call both search_nearby_places (if location provided) AND web_search. Both are required.';
      }
      
      const result = await chat.sendMessage(continueMessage);

      const response = result.response;
      const functionCalls = response.functionCalls();

      // If no function calls, check if we have both required tools
      if (!functionCalls || functionCalls.length === 0) {
        // Check if we're missing required tools
        const currentPlacesCalled = hasCalledPlacesAPI();
        const currentWebSearchCalled = hasCalledWebSearch();
        
        // If we have a location and detected a landmark but missing tools, enforce them
        if (location && currentPlacesCalled && !currentWebSearchCalled) {
          // Force web search call
          agentSteps.push({
            type: 'reasoning',
            content: 'Enforcing web_search call - required when landmark is detected',
            timestamp: new Date().toISOString(),
          });
          
          // Try to extract landmark name from previous tool calls for web search query
          let searchQuery = 'landmark history facts';
          const lastPlacesCall = toolCalls.find(tc => 
            tc.call.name === 'search_nearby_places' || tc.call.name === 'get_place_details'
          );
          if (lastPlacesCall?.result?.data?.name) {
            searchQuery = `${lastPlacesCall.result.data.name} history facts`;
          } else if (lastPlacesCall?.result?.data?.results?.[0]?.name) {
            searchQuery = `${lastPlacesCall.result.data.results[0].name} history facts`;
          }
          
          const forcedWebSearch: ToolCall = {
            name: 'web_search',
            arguments: { query: searchQuery, numResults: 3 },
          };
          
          agentSteps.push({
            type: 'tool_call',
            content: {
              tool: forcedWebSearch.name,
              arguments: forcedWebSearch.arguments,
            },
            timestamp: new Date().toISOString(),
          });
          
          const webSearchResult = await executeTool(forcedWebSearch);
          toolCalls.push({ call: forcedWebSearch, result: webSearchResult });
          
          agentSteps.push({
            type: 'tool_result',
            content: {
              tool: forcedWebSearch.name,
              success: webSearchResult.success,
              data: webSearchResult.data,
              error: webSearchResult.error,
              apiRequest: webSearchResult.apiRequest,
              apiResponse: webSearchResult.apiResponse,
            },
            timestamp: new Date().toISOString(),
          });
          
          // Send web search result to model and ask for final response
          await chat.sendMessage([{
            functionResponse: {
              name: 'web_search',
              response: webSearchResult.success ? webSearchResult.data : { error: webSearchResult.error },
            },
          }]);
          
          // Get final response after enforced web search
          const finalResult = await chat.sendMessage('Now provide your final tour guide explanation about the landmark or place in the image. Write a direct, engaging 2-3 paragraph explanation as if you are speaking to a tourist.');
          finalResponse = finalResult.response.text();
        } else if (location && !currentPlacesCalled && currentWebSearchCalled) {
          // Location provided but Places API not called - force it
          agentSteps.push({
            type: 'reasoning',
            content: 'Enforcing search_nearby_places call - required when location is provided and landmark is detected',
            timestamp: new Date().toISOString(),
          });
          
          const forcedPlacesSearch: ToolCall = {
            name: 'search_nearby_places',
            arguments: { 
              latitude: location.lat, 
              longitude: location.lng, 
              radius: 500, 
              maxResults: 10 
            },
          };
          
          agentSteps.push({
            type: 'tool_call',
            content: {
              tool: forcedPlacesSearch.name,
              arguments: forcedPlacesSearch.arguments,
            },
            timestamp: new Date().toISOString(),
          });
          
          const placesResult = await executeTool(forcedPlacesSearch);
          toolCalls.push({ call: forcedPlacesSearch, result: placesResult });
          
          agentSteps.push({
            type: 'tool_result',
            content: {
              tool: forcedPlacesSearch.name,
              success: placesResult.success,
              data: placesResult.data,
              error: placesResult.error,
              apiRequest: placesResult.apiRequest,
              apiResponse: placesResult.apiResponse,
            },
            timestamp: new Date().toISOString(),
          });
          
          // Send places result to model and ask for final response
          await chat.sendMessage([{
            functionResponse: {
              name: 'search_nearby_places',
              response: placesResult.success ? placesResult.data : { error: placesResult.error },
            },
          }]);
          
          // Get final response after enforced places search
          const finalResult = await chat.sendMessage('Now provide your final tour guide explanation about the landmark or place in the image. Write a direct, engaging 2-3 paragraph explanation as if you are speaking to a tourist.');
          finalResponse = finalResult.response.text();
        } else if (currentPlacesCalled && currentWebSearchCalled) {
          // Both tools called - we can accept final response
          finalResponse = response.text();
        } else {
          // No tools called and no response - might not be a landmark
          finalResponse = response.text();
        }
        
        agentSteps.push({
          type: 'final_response',
          content: finalResponse,
          timestamp: new Date().toISOString(),
        });
        break;
      }

      // Execute all function calls
      const functionResponses: any[] = [];
      
      for (const funcCall of functionCalls) {
        const toolCall: ToolCall = {
          name: funcCall.name,
          arguments: funcCall.args as Record<string, any>,
        };

        agentSteps.push({
          type: 'tool_call',
          content: {
            tool: toolCall.name,
            arguments: toolCall.arguments,
          },
          timestamp: new Date().toISOString(),
        });

        const toolResult = await executeTool(toolCall);
        toolCalls.push({ call: toolCall, result: toolResult });

        agentSteps.push({
          type: 'tool_result',
          content: {
            tool: toolCall.name,
            success: toolResult.success,
            data: toolResult.data,
            error: toolResult.error,
            apiRequest: toolResult.apiRequest,
            apiResponse: toolResult.apiResponse,
          },
          timestamp: new Date().toISOString(),
        });

        // Format response for Gemini
        functionResponses.push({
          functionResponse: {
            name: funcCall.name,
            response: toolResult.success 
              ? toolResult.data 
              : { error: toolResult.error || 'Unknown error' },
          },
        });
      }

      // Send tool results back to the model
      await chat.sendMessage(functionResponses);
    }

    // Extract nearby places and web search results from tool calls for display
    const nearbyPlaces: string[] = [];
    const webSearchResults: Array<{ query: string; results: any[] }> = [];
    
    toolCalls.forEach(({ call, result }) => {
      if (call.name === 'search_nearby_places' && result.success && result.data?.results) {
        result.data.results.forEach((place: any) => {
          if (place.name) nearbyPlaces.push(place.name);
        });
      }
      if (call.name === 'get_place_details' && result.success && result.data?.name) {
        nearbyPlaces.push(result.data.name);
      }
      if (call.name === 'web_search' && result.success && result.data) {
        webSearchResults.push({
          query: result.data.query || call.arguments.query,
          results: result.data.results || [],
        });
      }
    });

    return NextResponse.json({ 
      success: true,
      explanation: finalResponse,
      nearbyPlaces: [...new Set(nearbyPlaces)], // Remove duplicates
      webSearchResults, // Web search results
      agentSteps, // Show the agentic reasoning process
      toolCalls: toolCalls.map(tc => ({
        tool: tc.call.name,
        arguments: tc.call.arguments,
        result: tc.result.success ? 'Success' : `Error: ${tc.result.error}`,
      })),
      detailedToolCalls: toolCalls.map(tc => ({
        functionName: tc.call.name,
        functionArguments: tc.call.arguments,
        functionCall: {
          name: tc.call.name,
          arguments: tc.call.arguments,
        },
        returnValue: tc.result.success 
          ? { 
              ...tc.result.data, 
              apiRequest: tc.result.apiRequest,
              apiResponse: tc.result.apiResponse,
            } 
          : { error: tc.result.error },
        success: tc.result.success,
      })),
    });

  } catch (error: any) {
    console.error('Error in analyze route:', error);
    return NextResponse.json(
      { 
        error: 'Failed to analyze image',
        details: error.message,
        agentSteps,
      },
      { status: 500 }
    );
  }
}