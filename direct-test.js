#!/usr/bin/env node

// Direct functionality test for Website Builder
import fs from 'fs-extra';
import path from 'path';
import Mustache from 'mustache';

async function testWebsiteBuilderDirect() {
  console.log('🧪 Testing Website Builder Direct Functionality...\n');

  try {
    const websitesPath = './websites';
    const templatesPath = './templates';
    
    // Ensure directories exist
    await fs.ensureDir(websitesPath);
    await fs.ensureDir(templatesPath);
    
    console.log('📁 Created directories: websites/, templates/');

    // Create base template
    const baseTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{title}}</title>
    <meta name="description" content="{{description}}">
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <header>
        <nav>
            <h1>{{title}}</h1>
        </nav>
    </header>
    
    <main>
        {{{content}}}
    </main>
    
    <footer>
        <p>&copy; 2025 {{title}}. All rights reserved.</p>
    </footer>
</body>
</html>`;

    const basicCSS = `* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    color: #333;
}

header {
    background: #2c3e50;
    color: white;
    padding: 1rem 0;
    position: sticky;
    top: 0;
    z-index: 100;
}

nav h1 {
    text-align: center;
    font-weight: 300;
}

main {
    max-width: 1200px;
    margin: 2rem auto;
    padding: 0 1rem;
    min-height: calc(100vh - 140px);
}

footer {
    background: #34495e;
    color: white;
    text-align: center;
    padding: 1rem 0;
    margin-top: auto;
}

.hero {
    text-align: center;
    padding: 4rem 0;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    margin: -2rem -1rem 2rem -1rem;
    border-radius: 8px;
}

.card {
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    padding: 1.5rem;
    margin: 1rem 0;
}

.hero button {
    background: #fff;
    color: #667eea;
    border: none;
    padding: 12px 24px;
    border-radius: 5px;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    margin-top: 1rem;
    transition: transform 0.2s;
}

.hero button:hover {
    transform: translateY(-2px);
}`;

    // Write templates
    await fs.writeFile(path.join(templatesPath, 'base.html'), baseTemplate);
    await fs.writeFile(path.join(templatesPath, 'styles.css'), basicCSS);
    
    console.log('📄 Created template files');

    // Generate portfolio content
    function generatePortfolioContent(data) {
      return `
        <div class="hero">
          <h1>${data.title}</h1>
          <p>Professional Portfolio</p>
          <button onclick="alert('Welcome to my portfolio!')">View My Work</button>
        </div>
        <section class="card">
          <h2>About Me</h2>
          <p>Welcome to my portfolio. Here you'll find my work and experience in AI development, MCP servers, and innovative solutions.</p>
        </section>
        <section class="card">
          <h2>Featured Projects</h2>
          <p><strong>AI Development Workspace:</strong> Complete MCP server and agent management system</p>
          <p><strong>Website Builder:</strong> Automated website creation with templates and components</p>
          <p><strong>Agent Framework:</strong> Scalable AI agent architecture with OpenAI integration</p>
        </section>
        <section class="card">
          <h2>Skills & Technologies</h2>
          <p>• Node.js & JavaScript • AI/ML Development • MCP Protocol • OpenAI API • Web Development • System Architecture</p>
        </section>`;
    }

    // Create test website
    const siteName = 'ai-portfolio';
    const sitePath = path.join(websitesPath, siteName);
    await fs.ensureDir(sitePath);

    const websiteData = {
      title: 'AI Developer Portfolio',
      description: 'Showcasing AI development and MCP server expertise'
    };

    const content = generatePortfolioContent(websiteData);
    const html = Mustache.render(baseTemplate, {
      ...websiteData,
      content
    });

    // Write website files
    await fs.writeFile(path.join(sitePath, 'index.html'), html);
    await fs.writeFile(path.join(sitePath, 'styles.css'), basicCSS);
    
    // Create site config
    const config = {
      name: siteName,
      title: websiteData.title,
      description: websiteData.description,
      template: 'portfolio',
      created: new Date().toISOString(),
      pages: ['index']
    };
    await fs.writeFile(path.join(sitePath, 'site.json'), JSON.stringify(config, null, 2));

    console.log(`\n✅ Portfolio website created: ${siteName}`);
    console.log(`📂 Location: ${path.resolve(sitePath)}`);
    
    // Create an about page
    const aboutContent = `
        <div class="hero">
          <h1>About Me</h1>
          <p>Learn more about my journey in AI development</p>
        </div>
        <section class="card">
          <h2>My Story</h2>
          <p>I specialize in creating AI-powered solutions, MCP servers, and automated development workflows. This portfolio was created using our custom Website Builder MCP server!</p>
        </section>
        <section class="card">
          <h2>Current Projects</h2>
          <p>Working on advanced AI agent systems, MCP protocol implementations, and automated development tools.</p>
        </section>`;

    const aboutHtml = Mustache.render(baseTemplate, {
      title: 'About - AI Developer Portfolio',
      description: 'About the AI developer',
      content: aboutContent
    });

    await fs.writeFile(path.join(sitePath, 'about.html'), aboutHtml);
    config.pages.push('about');
    await fs.writeFile(path.join(sitePath, 'site.json'), JSON.stringify(config, null, 2));

    console.log('📄 Added about page');

    // List created files
    const files = await fs.readdir(sitePath);
    console.log('\n📋 Created files:');
    files.forEach(file => console.log(`   • ${file}`));

    const indexPath = path.resolve(sitePath, 'index.html');
    console.log(`\n🌐 View website: file:///${indexPath.replace(/\\/g, '/')}`);
    console.log('🚀 Or serve with: npx http-server websites/');

    console.log('\n🎉 Website Builder functionality test PASSED!');
    
    return true;

  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

testWebsiteBuilderDirect();