#!/usr/bin/env node
/**
 * Standalone MCP Server for TourPal
 * Run this as a separate process to expose Google Places API tools via MCP protocol
 * 
 * Usage: npm run mcp-server
 * Or: npx tsx src/server/mcp-server-standalone.ts
 */

import { startMCPServer } from '../lib/mcp-server';

// Start the MCP server
startMCPServer().catch((error) => {
  console.error('Failed to start MCP server:', error);
  process.exit(1);
});

