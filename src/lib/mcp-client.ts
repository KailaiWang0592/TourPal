/**
 * MCP Client for communicating with fastMCP server
 * This client makes HTTP requests to the fastMCP Python server
 */

export interface ToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
}

const MCP_SERVER_URL = process.env.MCP_SERVER_URL || 'http://localhost:8000';

/**
 * Execute a tool call via the fastMCP server
 */
export async function executeToolViaMCP(toolCall: ToolCall): Promise<ToolResult> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/tools/${toolCall.name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(toolCall.arguments),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      return {
        success: false,
        error: errorData.error || `HTTP ${response.status}`,
      };
    }

    const data = await response.json();
    
    // Handle fastMCP response format
    if (data.error) {
      return {
        success: false,
        error: data.error,
      };
    }

    return {
      success: true,
      data: data,
    };
  } catch (error: any) {
    console.error(`Error calling MCP tool ${toolCall.name}:`, error);
    return {
      success: false,
      error: error.message || 'Failed to communicate with MCP server',
    };
  }
}

/**
 * Get available tools from the fastMCP server
 */
export async function getAvailableTools(): Promise<string[]> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/tools`, {
      method: 'GET',
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    return data.tools || [];
  } catch (error) {
    console.error('Error fetching tools from MCP server:', error);
    return [];
  }
}

