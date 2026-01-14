'use client';

import { useEffect, useRef, useState } from 'react';

export default function ArchitectureDiagram() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-full p-6 bg-white border-2 border-gray-300 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-4 text-gray-900">🏗️ System Architecture & Flow</h2>
        <div className="flex justify-center items-center min-h-[600px]">
          <p className="text-gray-500">Loading diagram...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-6 bg-white border-2 border-gray-300 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4 text-gray-900">🏗️ System Architecture & Flow</h2>
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {/* Flowchart using SVG */}
          <svg viewBox="0 0 1200 1400" className="w-full h-auto">
            {/* Definitions for arrows */}
            <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#4a5568" />
              </marker>
            </defs>

            {/* Start Node - User Input: Light Blue */}
            <rect x="450" y="20" width="300" height="80" rx="10" fill="#dbeafe" stroke="#3b82f6" strokeWidth="2"/>
            <text x="600" y="50" textAnchor="middle" className="text-sm font-semibold fill-gray-900">User Uploads Image</text>
            <text x="600" y="75" textAnchor="middle" className="text-xs fill-gray-700">+ Location (GPS/Manual)</text>

            {/* Frontend - Client: Blue */}
            <rect x="450" y="140" width="300" height="60" rx="5" fill="#dbeafe" stroke="#2563eb" strokeWidth="2"/>
            <text x="600" y="170" textAnchor="middle" className="text-sm font-semibold fill-gray-900">Frontend (React)</text>

            {/* API Route - Backend: Purple */}
            <rect x="450" y="240" width="300" height="60" rx="5" fill="#e9d5ff" stroke="#9333ea" strokeWidth="2"/>
            <text x="600" y="270" textAnchor="middle" className="text-sm font-semibold fill-gray-900">API Route: /api/analyze</text>

            {/* Gemini - AI: Green */}
            <rect x="450" y="340" width="300" height="60" rx="5" fill="#d1fae5" stroke="#10b981" strokeWidth="2"/>
            <text x="600" y="365" textAnchor="middle" className="text-sm font-semibold fill-gray-900">Gemini 2.5 Flash</text>
            <text x="600" y="385" textAnchor="middle" className="text-xs fill-gray-700">with Function Calling</text>

            {/* Decision Diamond - Decision: Yellow */}
            <polygon points="600,440 700,480 600,520 500,480" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2"/>
            <text x="600" y="475" textAnchor="middle" className="text-xs font-semibold fill-gray-900">Agent Decides</text>
            <text x="600" y="495" textAnchor="middle" className="text-xs font-semibold fill-gray-900">Which Tools?</text>

            {/* Tool Options - Places API: Blue, Web Search: Orange */}
            <rect x="50" y="560" width="200" height="50" rx="5" fill="#dbeafe" stroke="#2563eb" strokeWidth="2"/>
            <text x="150" y="585" textAnchor="middle" className="text-xs font-semibold fill-gray-900">search_nearby_places</text>

            <rect x="300" y="560" width="200" height="50" rx="5" fill="#dbeafe" stroke="#2563eb" strokeWidth="2"/>
            <text x="400" y="585" textAnchor="middle" className="text-xs font-semibold fill-gray-900">get_place_details</text>

            <rect x="400" y="560" width="200" height="50" rx="5" fill="#fed7aa" stroke="#ea580c" strokeWidth="2"/>
            <text x="500" y="585" textAnchor="middle" className="text-xs font-semibold fill-gray-900">web_search</text>

            {/* MCP Server - Middleware: Cyan */}
            <rect x="400" y="650" width="400" height="60" rx="5" fill="#cffafe" stroke="#06b6d4" strokeWidth="2"/>
            <text x="600" y="680" textAnchor="middle" className="text-sm font-semibold fill-gray-900">MCP Server</text>
            <text x="600" y="700" textAnchor="middle" className="text-xs fill-gray-700">Tool Execution (Google Places API / SERP API)</text>

            {/* Back to Gemini - AI: Green */}
            <rect x="450" y="750" width="300" height="60" rx="5" fill="#d1fae5" stroke="#10b981" strokeWidth="2"/>
            <text x="600" y="775" textAnchor="middle" className="text-sm font-semibold fill-gray-900">Gemini Processes</text>
            <text x="600" y="795" textAnchor="middle" className="text-xs fill-gray-700">Tool Results</text>

            {/* Loop Decision - Decision: Yellow */}
            <polygon points="600,850 680,880 600,910 520,880" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2"/>
            <text x="600" y="885" textAnchor="middle" className="text-xs font-semibold fill-gray-900">More Tools</text>
            <text x="600" y="900" textAnchor="middle" className="text-xs font-semibold fill-gray-900">Needed?</text>

            {/* Synthesize - Processing: Pink */}
            <rect x="450" y="950" width="300" height="60" rx="5" fill="#fce7f3" stroke="#ec4899" strokeWidth="2"/>
            <text x="600" y="975" textAnchor="middle" className="text-sm font-semibold fill-gray-900">Synthesize Information</text>
            <text x="600" y="995" textAnchor="middle" className="text-xs fill-gray-700">Generate Final Explanation</text>

            {/* Response - Output: Green */}
            <rect x="450" y="1050" width="300" height="60" rx="5" fill="#d1fae5" stroke="#059669" strokeWidth="2"/>
            <text x="600" y="1075" textAnchor="middle" className="text-sm font-semibold fill-gray-900">Return Response</text>
            <text x="600" y="1095" textAnchor="middle" className="text-xs fill-gray-700">with Agent Steps & Results</text>

            {/* Display - Output: Green */}
            <rect x="400" y="1150" width="400" height="100" rx="5" fill="#d1fae5" stroke="#059669" strokeWidth="2"/>
            <text x="600" y="1175" textAnchor="middle" className="text-sm font-semibold fill-gray-900">Display Results</text>
            <text x="600" y="1195" textAnchor="middle" className="text-xs fill-gray-700">• Reasoning Process</text>
            <text x="600" y="1215" textAnchor="middle" className="text-xs fill-gray-700">• Tool Calls & Returns</text>
            <text x="600" y="1235" textAnchor="middle" className="text-xs fill-gray-700">• Web Search Results • Final Explanation</text>

            {/* Arrows */}
            <line x1="600" y1="100" x2="600" y2="140" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="200" x2="600" y2="240" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="300" x2="600" y2="340" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="400" x2="600" y2="440" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            
            <line x1="550" y1="480" x2="150" y2="560" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="480" x2="400" y2="560" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="650" y1="480" x2="500" y2="560" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            
            <line x1="150" y1="610" x2="450" y2="680" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="400" y1="610" x2="550" y2="680" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="500" y1="610" x2="650" y2="680" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            
            <line x1="600" y1="710" x2="600" y2="750" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="810" x2="600" y2="850" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="910" x2="600" y2="950" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="520" y1="880" x2="500" y2="480" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="1010" x2="600" y2="1050" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
            <line x1="600" y1="1110" x2="600" y2="1150" stroke="#4a5568" strokeWidth="2" markerEnd="url(#arrowhead)"/>
          </svg>
        </div>
      </div>
      
      {/* Legend */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-200 border-2 border-blue-600 rounded"></div>
          <span>User/Client</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-purple-200 border-2 border-purple-600 rounded"></div>
          <span>Backend API</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-200 border-2 border-green-600 rounded"></div>
          <span>AI Agent</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-200 border-2 border-yellow-600 rounded"></div>
          <span>Decision</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-200 border-2 border-blue-600 rounded"></div>
          <span>Places API</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-orange-200 border-2 border-orange-600 rounded"></div>
          <span>Web Search</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-cyan-200 border-2 border-cyan-600 rounded"></div>
          <span>MCP Server</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-pink-200 border-2 border-pink-600 rounded"></div>
          <span>Processing</span>
        </div>
      </div>
    </div>
  );
}

