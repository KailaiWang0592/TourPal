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
1. search_nearby_places - Find landmarks and attractions near a location
2. get_place_details - Get detailed information about a specific place
3. web_search - Perform a quick web search for additional context (use AFTER identifying a place)

Your workflow:
1. First, analyze the image to understand what you're looking at
2. If you see a landmark, building, or notable place, use the appropriate Google Places tools to identify it
3. If location is provided, you can search nearby places to identify the landmark
4. AFTER identifying the place, use web_search to get additional interesting facts, recent information, or historical context
5. Once you have enough information from both Places API and web search, you MUST provide a comprehensive 2-3 paragraph tour guide explanation about the landmark/place in the image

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

    // Agentic loop: let the agent call tools and reason
    while (iteration < maxIterations) {
      iteration++;
      
      // Different message based on whether we've made tool calls
      const continueMessage = toolCalls.length > 0
        ? 'Now that you have gathered information from the tools, provide your final tour guide explanation about the landmark or place in the image. Write a direct, engaging 2-3 paragraph explanation as if you are speaking to a tourist. Do not reference that you have already provided information - just write the explanation directly.'
        : 'Continue your analysis. Use tools if needed to gather more information about the landmark or place in the image.';
      
      const result = await chat.sendMessage(continueMessage);

      const response = result.response;
      const functionCalls = response.functionCalls();

      // If no function calls, we have the final response
      if (!functionCalls || functionCalls.length === 0) {
        finalResponse = response.text();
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