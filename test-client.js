#!/usr/bin/env node

// Test script for Website Builder MCP Server
import { spawn } from 'child_process';
import { Readable, Writable } from 'stream';

class MCPClient {
  constructor() {
    this.messageId = 1;
  }

  async testServer() {
    console.log('🧪 Testing Website Builder MCP Server...\n');

    // Start the MCP server
    const serverProcess = spawn('node', ['server.js'], {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'inherit']
    });

    // Wait a moment for server to initialize
    await new Promise(resolve => setTimeout(resolve, 1000));

    try {
      // Test 1: List available tools
      console.log('📋 Test 1: Listing available tools...');
      const toolsResponse = await this.sendRequest(serverProcess, {
        jsonrpc: '2.0',
        id: this.messageId++,
        method: 'tools/list'
      });
      
      console.log('Available tools:', toolsResponse.result.tools.map(t => t.name));
      console.log('✅ Tools listed successfully\n');

      // Test 2: Create a sample website
      console.log('🏗️  Test 2: Creating a sample website...');
      const createResponse = await this.sendRequest(serverProcess, {
        jsonrpc: '2.0',
        id: this.messageId++,
        method: 'tools/call',
        params: {
          name: 'create_website',
          arguments: {
            name: 'test-portfolio',
            template: 'portfolio',
            title: 'My Test Portfolio',
            description: 'A test portfolio website created by MCP'
          }
        }
      });

      console.log('Create website result:');
      console.log(createResponse.result.content[0].text);
      console.log('✅ Website created successfully\n');

      // Test 3: Add a page
      console.log('📄 Test 3: Adding a new page...');
      const addPageResponse = await this.sendRequest(serverProcess, {
        jsonrpc: '2.0',
        id: this.messageId++,
        method: 'tools/call',
        params: {
          name: 'add_page',
          arguments: {
            siteName: 'test-portfolio',
            pageName: 'about',
            title: 'About Me',
            content: '<div class="hero"><h1>About Me</h1><p>This is my about page!</p></div><div class="card"><h2>Skills</h2><p>I am skilled in AI development and MCP servers.</p></div>'
          }
        }
      });

      console.log('Add page result:');
      console.log(addPageResponse.result.content[0].text);
      console.log('✅ Page added successfully\n');

      // Test 4: Generate a component
      console.log('🧩 Test 4: Generating a component...');
      const componentResponse = await this.sendRequest(serverProcess, {
        jsonrpc: '2.0',
        id: this.messageId++,
        method: 'tools/call',
        params: {
          name: 'generate_component',
          arguments: {
            type: 'hero',
            props: {
              title: 'Welcome to My Site',
              subtitle: 'Building amazing things with AI',
              cta: 'Get Started'
            },
            style: 'modern'
          }
        }
      });

      console.log('Component generation result:');
      console.log(componentResponse.result.content[0].text);
      console.log('✅ Component generated successfully\n');

      // Test 5: List websites
      console.log('📋 Test 5: Listing all websites...');
      const listResponse = await this.sendRequest(serverProcess, {
        jsonrpc: '2.0',
        id: this.messageId++,
        method: 'tools/call',
        params: {
          name: 'list_websites',
          arguments: {}
        }
      });

      console.log('Websites list:');
      console.log(listResponse.result.content[0].text);
      console.log('✅ Websites listed successfully\n');

    } catch (error) {
      console.error('❌ Test failed:', error);
    } finally {
      // Clean up
      serverProcess.kill();
      console.log('🏁 Test completed. Server stopped.');
    }
  }

  async sendRequest(serverProcess, request) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Request timeout'));
      }, 10000);

      let responseData = '';

      const onData = (data) => {
        responseData += data.toString();
        
        // Try to parse JSON response
        try {
          const response = JSON.parse(responseData.trim());
          clearTimeout(timeout);
          serverProcess.stdout.off('data', onData);
          resolve(response);
        } catch (e) {
          // Not complete JSON yet, wait for more data
        }
      };

      serverProcess.stdout.on('data', onData);

      // Send request
      const requestStr = JSON.stringify(request) + '\n';
      serverProcess.stdin.write(requestStr);
    });
  }
}

// Run the test
const client = new MCPClient();
client.testServer().catch(console.error);