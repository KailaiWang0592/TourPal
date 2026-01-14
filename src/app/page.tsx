'use client';
import { useState } from 'react';

// Helper function to create concise summary of API response
function getApiResponseSummary(apiResponse: any): string {
  if (!apiResponse) return '';
  
  if (apiResponse.results && Array.isArray(apiResponse.results)) {
    return `${apiResponse.results.length} result(s) returned`;
  }
  if (apiResponse.result) {
    return `Place details for: ${apiResponse.result.name || 'Unknown'}`;
  }
  if (apiResponse.organic_results && Array.isArray(apiResponse.organic_results)) {
    return `${apiResponse.organic_results.length} search result(s)`;
  }
  
  const keys = Object.keys(apiResponse);
  return `${keys.length} field(s): ${keys.slice(0, 3).join(', ')}${keys.length > 3 ? '...' : ''}`;
}

// Helper function to get concise params summary
function getParamsSummary(params: any): string {
  if (!params) return 'None';
  const keys = Object.keys(params);
  return keys.map(key => `${key}: ${typeof params[key] === 'object' ? JSON.stringify(params[key]).substring(0, 50) : params[key]}`).join(', ');
}

export default function Home() {
  const [image, setImage] = useState<string | null>(null);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [useManualLocation, setUseManualLocation] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  
  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setImage(reader.result as string);
      setResult(null);
      setError(null);
    };
    reader.readAsDataURL(file);

    // Only get GPS if not using manual location
    if (!useManualLocation && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('Geolocation error:', error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  };

  const handleManualLocationToggle = (manual: boolean) => {
    setUseManualLocation(manual);
    if (!manual) {
      // Clear manual inputs when switching back to GPS
      setManualLat('');
      setManualLng('');
    }
  };

  const getLocationForAnalysis = () => {
    if (useManualLocation) {
      const lat = parseFloat(manualLat);
      const lng = parseFloat(manualLng);
      if (isNaN(lat) || isNaN(lng)) return null;
      return { lat, lng };
    }
    return location;
  };

  const handleAnalyze = async () => {
    if (!image) return;

    const analysisLocation = getLocationForAnalysis();

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image, location: analysisLocation }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze');
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const currentLocation = getLocationForAnalysis();

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-5xl font-bold mb-2 text-gray-900">TourPal</h1>
        <p className="text-gray-600 mb-2">Your AI tour guide</p>
        <div className="mb-8 inline-flex items-center gap-2 px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-semibold">
          <span className="animate-pulse">🤖</span>
          Agentic System with MCP Server & Tool Calling
        </div>

        {/* Architecture Diagram */}
        <div className="mb-8">
          <div className="w-full p-6 bg-white border-2 border-gray-300 rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-4 text-gray-900">🏗️ System Architecture & Flow</h2>
            <div className="w-full flex justify-center">
              <img 
                src="/workflow_diagram/workflow_diagram.png" 
                alt="Workflow Diagram" 
                className="max-w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>
        
        {/* Location Mode Toggle */}
        <div className="mb-6 p-4 bg-white border border-gray-300 rounded-lg">
          <p className="font-semibold text-gray-800 mb-3">Location Mode:</p>
          <div className="flex gap-4">
            <button
              onClick={() => handleManualLocationToggle(false)}
              className={`flex-1 py-2 px-4 rounded-lg font-semibold transition ${
                !useManualLocation
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              📍 Use GPS
            </button>
            <button
              onClick={() => handleManualLocationToggle(true)}
              className={`flex-1 py-2 px-4 rounded-lg font-semibold transition ${
                useManualLocation
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              ✏️ Manual Input
            </button>
          </div>

          {/* Manual Location Inputs */}
          {useManualLocation && (
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Latitude
                </label>
                <input
                  type="text"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="e.g., 40.748817"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Longitude
                </label>
                <input
                  type="text"
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  placeholder="e.g., -73.985428"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="text-xs text-gray-500 mt-2">
                💡 Tip: Right-click on Google Maps and select coordinates to copy
              </div>
            </div>
          )}
        </div>

        <input 
          type="file" 
          accept="image/*" 
          capture="environment"
          onChange={handleUpload}
          className="mb-6 block w-full text-sm text-gray-500
            file:mr-4 file:py-2 file:px-4
            file:rounded-full file:border-0
            file:text-sm file:font-semibold
            file:bg-blue-50 file:text-blue-700
            hover:file:bg-blue-100"
        />
        
        {image && (
          <div className="space-y-4">
            <img src={image} alt="Preview" className="w-full rounded-lg shadow-lg" />
            
            {currentLocation && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 font-semibold">
                  ✅ Location {useManualLocation ? 'Set' : 'Captured'}
                </p>
                <p className="text-sm text-green-700 mt-1">
                  📍 {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}
                </p>
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg 
                font-semibold hover:bg-blue-700 disabled:bg-gray-400 
                disabled:cursor-not-allowed transition"
            >
              {loading ? 'Analyzing...' : 'Analyze Image 🔍'}
            </button>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 font-semibold">❌ Error</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                {/* Agentic Reasoning Process */}
                {result.agentSteps && result.agentSteps.length > 0 && (
                  <div className="p-4 bg-indigo-50 border-2 border-indigo-300 rounded-lg">
                    <p className="text-indigo-900 font-bold mb-3 text-lg">
                      🧠 Agentic Reasoning Process
                    </p>
                    <div className="space-y-3">
                      {result.agentSteps.map((step: any, idx: number) => (
                        <div key={idx} className="bg-white p-3 rounded border border-indigo-200">
                          {step.type === 'reasoning' && (
                            <div className="flex items-start gap-2">
                              <span className="text-indigo-600">💭</span>
                              <div className="flex-1">
                                <p className="text-xs text-indigo-600 font-semibold mb-1">REASONING</p>
                                <p className="text-sm text-gray-700">{step.content}</p>
                              </div>
                            </div>
                          )}
                          {step.type === 'tool_call' && (
                            <div className="flex items-start gap-2">
                              <span className="text-blue-600">🔧</span>
                              <div className="flex-1">
                                <p className="text-xs text-blue-600 font-semibold mb-1">TOOL CALL</p>
                                <p className="text-sm font-mono text-gray-800 mb-1">
                                  {step.content.tool}
                                </p>
                                <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded mt-1">
                                  <pre className="whitespace-pre-wrap">
                                    {JSON.stringify(step.content.arguments, null, 2)}
                                  </pre>
                                </div>
                              </div>
                            </div>
                          )}
                          {step.type === 'tool_result' && (
                            <div className="flex items-start gap-2">
                              <span className={step.content.success ? 'text-green-600' : 'text-red-600'}>
                                {step.content.success ? '✅' : '❌'}
                              </span>
                              <div className="flex-1">
                                <p className="text-xs font-semibold mb-1" style={{ color: step.content.success ? '#059669' : '#dc2626' }}>
                                  TOOL RESULT - {step.content.tool}
                                </p>
                                
                                {/* API Request Details - Collapsible */}
                                {step.content.apiRequest && (() => {
                                  const sectionId = `api-request-${step.timestamp}`;
                                  const isExpanded = expandedSections.has(sectionId);
                                  return (
                                    <div className="mb-2">
                                      <button
                                        onClick={() => toggleSection(sectionId)}
                                        className="w-full text-left"
                                      >
                                        <p className="text-xs font-semibold text-blue-700 mb-1 flex items-center justify-between">
                                          <span>📤 API Request:</span>
                                          <span className="text-blue-500">{isExpanded ? '▼' : '▶'}</span>
                                        </p>
                                      </button>
                                      {isExpanded ? (
                                        <div className="bg-blue-50 border border-blue-200 p-2 rounded text-xs">
                                          <div className="mb-1">
                                            <span className="font-semibold">Method:</span> {step.content.apiRequest.method}
                                          </div>
                                          <div className="mb-1">
                                            <span className="font-semibold">URL:</span> 
                                            <span className="font-mono text-xs break-all ml-1">{step.content.apiRequest.url}</span>
                                          </div>
                                          {step.content.apiRequest.params && (
                                            <div>
                                              <span className="font-semibold">Parameters:</span>
                                              <pre className="mt-1 whitespace-pre-wrap text-xs font-mono bg-white p-1 rounded border max-h-64 overflow-auto">
                                                {JSON.stringify(step.content.apiRequest.params, null, 2)}
                                              </pre>
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <div className="bg-blue-50 border border-blue-200 p-2 rounded text-xs text-gray-600">
                                          <div className="mb-1">
                                            <span className="font-semibold">Method:</span> {step.content.apiRequest.method}
                                          </div>
                                          <div className="mb-1">
                                            <span className="font-semibold">URL:</span> 
                                            <span className="font-mono text-xs break-all ml-1">{step.content.apiRequest.url}</span>
                                          </div>
                                          {step.content.apiRequest.params && (
                                            <div>
                                              <span className="font-semibold">Parameters:</span>
                                              <span className="ml-1 text-gray-500">{getParamsSummary(step.content.apiRequest.params)}</span>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}

                                {/* API Response (Full Raw Data) - Collapsible */}
                                {step.content.apiResponse && (() => {
                                  const sectionId = `api-response-${step.timestamp}`;
                                  const isExpanded = expandedSections.has(sectionId);
                                  const summary = getApiResponseSummary(step.content.apiResponse);
                                  return (
                                    <div className="mb-2">
                                      <button
                                        onClick={() => toggleSection(sectionId)}
                                        className="w-full text-left"
                                      >
                                        <p className="text-xs font-semibold text-purple-700 mb-1 flex items-center justify-between">
                                          <span>📥 API Response (Full Raw Data):</span>
                                          <span className="text-purple-500">{isExpanded ? '▼' : '▶'}</span>
                                        </p>
                                      </button>
                                      {isExpanded ? (
                                        <div className="bg-purple-50 border border-purple-200 p-2 rounded text-xs max-h-96 overflow-auto">
                                          <pre className="whitespace-pre-wrap font-mono text-xs">
                                            {JSON.stringify(step.content.apiResponse, null, 2)}
                                          </pre>
                                        </div>
                                      ) : (
                                        <div className="bg-purple-50 border border-purple-200 p-2 rounded text-xs text-gray-600">
                                          <span className="text-gray-500">{summary || 'Click to expand full response'}</span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}

                                {/* Processed Data - Collapsible */}
                                {step.content.success ? (() => {
                                  const sectionId = `processed-data-${step.timestamp}`;
                                  const isExpanded = expandedSections.has(sectionId);
                                  const dataStr = JSON.stringify(step.content.data, null, 2);
                                  const preview = dataStr.length > 200 ? dataStr.substring(0, 200) + '...' : dataStr;
                                  return (
                                    <div className="mb-2">
                                      <button
                                        onClick={() => toggleSection(sectionId)}
                                        className="w-full text-left"
                                      >
                                        <p className="text-xs font-semibold text-green-700 mb-1 flex items-center justify-between">
                                          <span>✨ Processed Data:</span>
                                          <span className="text-green-500">{isExpanded ? '▼' : '▶'}</span>
                                        </p>
                                      </button>
                                      {isExpanded ? (
                                        <div className="text-xs text-gray-600 bg-green-50 p-2 rounded max-h-64 overflow-auto">
                                          <pre className="whitespace-pre-wrap">
                                            {dataStr}
                                          </pre>
                                        </div>
                                      ) : (
                                        <div className="text-xs text-gray-600 bg-green-50 p-2 rounded">
                                          <pre className="whitespace-pre-wrap text-gray-500">
                                            {preview}
                                          </pre>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })() : (
                                  <p className="text-xs text-red-700">{step.content.error}</p>
                                )}
                              </div>
                            </div>
                          )}
                          {step.type === 'final_response' && (
                            <div className="flex items-start gap-2">
                              <span className="text-purple-600">✨</span>
                              <div className="flex-1">
                                <p className="text-xs text-purple-600 font-semibold mb-1">FINAL RESPONSE</p>
                                <p className="text-sm text-gray-700">{step.content}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Detailed Function Calls & Returns */}
                {result.detailedToolCalls && result.detailedToolCalls.length > 0 && (
                  <div className="p-4 bg-slate-50 border-2 border-slate-400 rounded-lg">
                    <p className="text-slate-900 font-bold mb-3 text-lg">
                      📋 Exact Function Calls & Returns
                    </p>
                    <div className="space-y-4">
                      {result.detailedToolCalls.map((tc: any, idx: number) => (
                        <div key={idx} className="bg-white p-4 rounded border border-slate-300 shadow-sm">
                          <div className="mb-3">
                            <p className="text-xs text-slate-500 font-semibold mb-1">Step {idx + 1}</p>
                            <p className="text-sm font-bold text-slate-900">
                              Function: <span className="font-mono text-blue-700">{tc.functionName}</span>
                            </p>
                            <p className={`text-xs mt-1 ${tc.success ? 'text-green-700' : 'text-red-700'}`}>
                              Status: {tc.success ? '✅ Success' : '❌ Error'}
                            </p>
                          </div>
                          
                          <div className="space-y-3">
                            {/* Function Call - Collapsible */}
                            {(() => {
                              const sectionId = `function-call-${idx}`;
                              const isExpanded = expandedSections.has(sectionId);
                              const dataStr = JSON.stringify(tc.functionCall, null, 2);
                              const preview = dataStr.length > 150 ? dataStr.substring(0, 150) + '...' : dataStr;
                              return (
                                <div>
                                  <button
                                    onClick={() => toggleSection(sectionId)}
                                    className="w-full text-left"
                                  >
                                    <p className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                                      <span>📤 Function Call:</span>
                                      <span className="text-blue-500">{isExpanded ? '▼' : '▶'}</span>
                                    </p>
                                  </button>
                                  {isExpanded ? (
                                    <div className="bg-blue-50 border border-blue-200 p-3 rounded">
                                      <pre className="text-xs font-mono text-blue-900 whitespace-pre-wrap overflow-auto">
                                        {dataStr}
                                      </pre>
                                    </div>
                                  ) : (
                                    <div className="bg-blue-50 border border-blue-200 p-3 rounded">
                                      <pre className="text-xs font-mono text-blue-700 whitespace-pre-wrap text-gray-500">
                                        {preview}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Arguments - Collapsible */}
                            {(() => {
                              const sectionId = `function-args-${idx}`;
                              const isExpanded = expandedSections.has(sectionId);
                              const dataStr = JSON.stringify(tc.functionArguments, null, 2);
                              const preview = dataStr.length > 150 ? dataStr.substring(0, 150) + '...' : dataStr;
                              return (
                                <div>
                                  <button
                                    onClick={() => toggleSection(sectionId)}
                                    className="w-full text-left"
                                  >
                                    <p className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                                      <span>📥 Arguments Passed:</span>
                                      <span className="text-amber-500">{isExpanded ? '▼' : '▶'}</span>
                                    </p>
                                  </button>
                                  {isExpanded ? (
                                    <div className="bg-amber-50 border border-amber-200 p-3 rounded">
                                      <pre className="text-xs font-mono text-amber-900 whitespace-pre-wrap overflow-auto">
                                        {dataStr}
                                      </pre>
                                    </div>
                                  ) : (
                                    <div className="bg-amber-50 border border-amber-200 p-3 rounded">
                                      <pre className="text-xs font-mono text-amber-700 whitespace-pre-wrap text-gray-500">
                                        {preview}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* API Request - Show if available - Collapsible */}
                            {tc.returnValue?.apiRequest && (() => {
                              const sectionId = `detailed-api-request-${idx}`;
                              const isExpanded = expandedSections.has(sectionId);
                              return (
                                <div>
                                  <button
                                    onClick={() => toggleSection(sectionId)}
                                    className="w-full text-left"
                                  >
                                    <p className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                                      <span>🌐 API Request (Full Details):</span>
                                      <span className="text-indigo-500">{isExpanded ? '▼' : '▶'}</span>
                                    </p>
                                  </button>
                                  {isExpanded ? (
                                    <div className="bg-indigo-50 border border-indigo-200 p-3 rounded">
                                      <div className="mb-2">
                                        <span className="text-xs font-semibold text-indigo-800">Method:</span>
                                        <span className="text-xs text-indigo-900 ml-2">{tc.returnValue.apiRequest.method}</span>
                                      </div>
                                      <div className="mb-2">
                                        <span className="text-xs font-semibold text-indigo-800">URL:</span>
                                        <span className="text-xs text-indigo-900 ml-2 font-mono break-all">{tc.returnValue.apiRequest.url}</span>
                                      </div>
                                      {tc.returnValue.apiRequest.params && (
                                        <div>
                                          <span className="text-xs font-semibold text-indigo-800">Parameters:</span>
                                          <pre className="text-xs font-mono text-indigo-900 whitespace-pre-wrap overflow-auto mt-1 bg-white p-2 rounded border max-h-64">
                                            {JSON.stringify(tc.returnValue.apiRequest.params, null, 2)}
                                          </pre>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="bg-indigo-50 border border-indigo-200 p-3 rounded text-xs text-gray-600">
                                      <div className="mb-1">
                                        <span className="font-semibold">Method:</span> {tc.returnValue.apiRequest.method}
                                      </div>
                                      <div className="mb-1">
                                        <span className="font-semibold">URL:</span> 
                                        <span className="font-mono break-all ml-1">{tc.returnValue.apiRequest.url}</span>
                                      </div>
                                      {tc.returnValue.apiRequest.params && (
                                        <div>
                                          <span className="font-semibold">Parameters:</span>
                                          <span className="ml-1 text-gray-500">{getParamsSummary(tc.returnValue.apiRequest.params)}</span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* API Response - Full Raw Data - Collapsible */}
                            {tc.returnValue?.apiResponse && (() => {
                              const sectionId = `detailed-api-response-${idx}`;
                              const isExpanded = expandedSections.has(sectionId);
                              const summary = getApiResponseSummary(tc.returnValue.apiResponse);
                              return (
                                <div>
                                  <button
                                    onClick={() => toggleSection(sectionId)}
                                    className="w-full text-left"
                                  >
                                    <p className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                                      <span>📥 API Response (Full Raw Data):</span>
                                      <span className="text-purple-500">{isExpanded ? '▼' : '▶'}</span>
                                    </p>
                                  </button>
                                  {isExpanded ? (
                                    <div className="bg-purple-50 border border-purple-200 p-3 rounded">
                                      <pre className="text-xs font-mono text-purple-900 whitespace-pre-wrap overflow-auto max-h-96">
                                        {JSON.stringify(tc.returnValue.apiResponse, null, 2)}
                                      </pre>
                                    </div>
                                  ) : (
                                    <div className="bg-purple-50 border border-purple-200 p-3 rounded text-xs text-gray-600">
                                      <span className="text-gray-500">{summary || 'Click to expand full response'}</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Return Value (Processed Data) - Collapsible */}
                            {(() => {
                              const sectionId = `processed-return-${idx}`;
                              const isExpanded = expandedSections.has(sectionId);
                              const dataStr = JSON.stringify(tc.returnValue, null, 2);
                              const preview = dataStr.length > 200 ? dataStr.substring(0, 200) + '...' : dataStr;
                              return (
                                <div>
                                  <button
                                    onClick={() => toggleSection(sectionId)}
                                    className="w-full text-left"
                                  >
                                    <p className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                                      <span>✨ Return Value (Processed Data):</span>
                                      <span className={tc.success ? 'text-green-500' : 'text-red-500'}>{isExpanded ? '▼' : '▶'}</span>
                                    </p>
                                  </button>
                                  {isExpanded ? (
                                    <div className={`border p-3 rounded ${tc.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                                      <pre className={`text-xs font-mono whitespace-pre-wrap overflow-auto max-h-96 ${tc.success ? 'text-green-900' : 'text-red-900'}`}>
                                        {dataStr}
                                      </pre>
                                    </div>
                                  ) : (
                                    <div className={`border p-3 rounded ${tc.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                                      <pre className={`text-xs font-mono whitespace-pre-wrap ${tc.success ? 'text-green-700' : 'text-red-700'} text-gray-500`}>
                                        {preview}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tool Calls Summary */}
                {result.toolCalls && result.toolCalls.length > 0 && (
                  <div className="p-4 bg-blue-50 border border-blue-300 rounded-lg">
                    <p className="text-blue-900 font-bold mb-2">🔧 Tool Calls Summary:</p>
                    <div className="space-y-2">
                      {result.toolCalls.map((tc: any, idx: number) => (
                        <div key={idx} className="bg-white p-2 rounded text-sm">
                          <span className="font-semibold text-blue-800">{tc.tool}</span>
                          <span className="text-gray-600 mx-2">→</span>
                          <span className={tc.result.includes('Error') ? 'text-red-600' : 'text-green-600'}>
                            {tc.result}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Web Search Results */}
                {result.webSearchResults && result.webSearchResults.length > 0 && (
                  <div className="p-4 bg-orange-50 border border-orange-300 rounded-lg">
                    <p className="text-orange-900 font-bold mb-2">🌐 Web Search Results:</p>
                    <div className="space-y-3">
                      {result.webSearchResults.map((search: any, idx: number) => (
                        <div key={idx} className="bg-white p-3 rounded border border-orange-200">
                          <p className="text-sm font-semibold text-orange-800 mb-2">
                            Query: "{search.query}"
                          </p>
                          <div className="space-y-2">
                            {search.results.map((result: any, rIdx: number) => (
                              <div key={rIdx} className="text-xs text-gray-700">
                                <p className="font-semibold text-gray-900">{result.title}</p>
                                <p className="text-gray-600 mt-1">{result.snippet}</p>
                                <a 
                                  href={result.link} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline text-xs"
                                >
                                  {result.link}
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Formatted Display */}
                <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-md">
                  <p className="text-lg font-semibold mb-3 text-gray-900">📖 Tour Guide Explanation:</p>
                  <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {result.explanation}
                  </p>
                  
                  {result.nearbyPlaces && result.nearbyPlaces.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <p className="text-sm text-gray-600 font-semibold mb-2">📍 Places Identified by Agent:</p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {result.nearbyPlaces.map((place: string, idx: number) => (
                          <li key={idx}>• {place}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Raw Data (Collapsible) */}
                <details className="p-4 bg-gray-50 border border-gray-300 rounded-lg">
                  <summary className="cursor-pointer text-gray-700 font-semibold">
                    🔍 View Raw API Data
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div>
                      <p className="text-xs text-gray-600 font-semibold mb-1">Agent Steps:</p>
                      <div className="bg-gray-100 p-3 rounded text-xs font-mono overflow-auto max-h-40">
                        <pre>{JSON.stringify(result.agentSteps, null, 2)}</pre>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 font-semibold mb-1">Tool Calls:</p>
                      <div className="bg-gray-100 p-3 rounded text-xs font-mono overflow-auto max-h-40">
                        <pre>{JSON.stringify(result.toolCalls, null, 2)}</pre>
                      </div>
                    </div>
                  </div>
                </details>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}