# TourPal - Agentic AI Tour Guide

TourPal is an **agentic AI system** powered by Google Gemini that uses **Model Context Protocol (MCP)** servers and **tool calling** to provide intelligent tour guide services. The AI agent autonomously decides when and how to use Google Places API tools to identify landmarks and provide detailed explanations.

## 🤖 Agentic Capabilities

This system demonstrates true agentic AI behavior:

- **Autonomous Tool Calling**: The AI agent decides which tools to call based on image analysis
- **Multi-Step Reasoning**: The agent can make multiple tool calls in sequence to gather information
- **Context-Aware Decisions**: The agent uses location data and image analysis to determine the best tools to use
- **MCP Server Integration**: Tools are exposed via a Model Context Protocol server architecture

## 🛠️ MCP Server & Tools

The system includes a **Model Context Protocol (MCP) server** that wraps Google Places API and SERP API functionality. The MCP server provides three tools:

1. **`search_nearby_places`** - Search for landmarks within a radius
2. **`get_place_details`** - Get detailed information about a specific place
3. **`web_search`** - Perform quick web searches for additional context (uses SERP API)

### MCP Server Architecture

- **`src/lib/mcp-server.ts`** - Full MCP server implementation using `@modelcontextprotocol/sdk`
- **`src/lib/mcp-tools.ts`** - Direct tool implementations (used by the API route)
- **`src/server/mcp-server-standalone.ts`** - Standalone MCP server script

The agent autonomously decides which tools to call and in what order to provide the best tour guide experience.

### Running the MCP Server Standalone

You can run the MCP server as a separate process:

```bash
npm run mcp-server
```

This starts the MCP server on stdio, which can be connected to by MCP clients. The Next.js API route uses the tools directly via `mcp-tools.ts` for better performance.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- Google Gemini API Key
- Google Maps API Key (with Places API enabled)

### Environment Variables

Create a `.env.local` file:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
SERP_API_KEY=your_serp_api_key_here
```

Get your SERP API key from: https://serpapi.com/

### Installation

```bash
npm install
# or
yarn install
# or
pnpm install
```

### Run Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 📸 How It Works

1. **Upload an Image**: Take or upload a photo of a landmark or location
2. **Location Input**: Provide GPS coordinates or use device location
3. **Agentic Analysis**: 
   - The AI agent analyzes the image
   - Decides which Google Places API tools to call to identify the landmark
   - After identifying the place, performs a quick web search for additional context
   - Synthesizes information from both Places API and web search into a comprehensive explanation
4. **View Results**: See the agentic reasoning process, tool calls, web search results, and final explanation

## 🧠 Agentic Reasoning Display

The UI shows the complete agentic reasoning process:
- **Reasoning steps**: What the agent is thinking
- **Tool calls**: Which tools the agent decided to use (Google Places API + Web Search)
- **Tool results**: Data returned from API calls
- **Web search results**: Additional context from web searches
- **Final response**: Synthesized explanation combining all information

## 🏗️ Architecture

```
src/
├── app/
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts          # Agentic API endpoint
│   └── page.tsx                   # Frontend with agentic display
├── lib/
│   ├── mcp-server.ts              # MCP server implementation
│   └── mcp-tools.ts               # Direct tool implementations
└── server/
    └── mcp-server-standalone.ts   # Standalone MCP server script
```

## 🔧 Technology Stack

- **Next.js 16** - React framework
- **Google Gemini 2.5 Flash** - AI model with function calling
- **Google Places API** - Location and landmark data
- **SERP API** - Web search functionality
- **@modelcontextprotocol/sdk** - MCP server implementation
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Google Gemini Function Calling](https://ai.google.dev/docs/function_calling)
- [Model Context Protocol](https://modelcontextprotocol.io)
- [Google Places API](https://developers.google.com/maps/documentation/places/web-service)

## 🎯 Key Features

✅ **True Agentic System** - AI makes autonomous decisions about tool usage  
✅ **MCP Server Architecture** - Clean separation of tools and agent logic  
✅ **Multi-Tool Orchestration** - Agent can call multiple tools in sequence  
✅ **Web Search Integration** - Quick web searches for additional context after identifying places  
✅ **Transparent Reasoning** - Full visibility into agent's decision-making process  
✅ **Real-time Tool Execution** - Live API calls based on agent decisions
