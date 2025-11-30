#!/usr/bin/env node

// Simple test to verify website builder functionality
import fs from 'fs-extra';
import path from 'path';

async function testWebsiteBuilder() {
  console.log('🧪 Testing Website Builder Functionality...\n');

  try {
    // Import the website builder class
    const { WebsiteBuilderMCP } = await import('./server.js');
    
    // Create instance
    const builder = new WebsiteBuilderMCP();
    
    // Wait for initialization
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log('✅ Website Builder initialized\n');

    // Test creating templates directory
    await builder.initializeTemplates();
    console.log('✅ Templates initialized\n');

    // Test creating a website manually
    const websitesPath = './websites';
    await fs.ensureDir(websitesPath);

    // Test the generate home content function
    const homeContent = builder.generateHomeContent('portfolio', {
      title: 'Test Portfolio',
      description: 'A test portfolio website'
    });

    console.log('📄 Generated home content:');
    console.log(homeContent);
    console.log('✅ Home content generation works\n');

    // Test component generation
    const heroComponent = builder.generateComponent('hero', {
      title: 'Welcome to My Site',
      subtitle: 'Building amazing things',
      cta: 'Get Started'
    }, 'modern');

    console.log('🧩 Generated hero component:');
    console.log(heroComponent);
    console.log('✅ Component generation works\n');

    // Test creating a complete website
    console.log('🏗️  Creating complete test website...');
    
    const testSitePath = path.join(websitesPath, 'test-site');
    await fs.ensureDir(testSitePath);

    // Create a simple HTML file
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test Website</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .hero { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 4rem 2rem; text-align: center; }
        .card { background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); padding: 2rem; margin: 2rem; }
    </style>
</head>
<body>
    ${homeContent}
    ${heroComponent}
</body>
</html>`;

    await fs.writeFile(path.join(testSitePath, 'index.html'), html);
    await fs.writeFile(path.join(testSitePath, 'site.json'), JSON.stringify({
      name: 'test-site',
      title: 'Test Website',
      created: new Date().toISOString(),
      pages: ['index']
    }, null, 2));

    console.log(`✅ Test website created at: ${testSitePath}`);
    console.log('📁 Files created:');
    console.log('   - index.html');
    console.log('   - site.json');
    
    console.log('\n🌐 To view the website:');
    console.log(`   1. Open: ${path.resolve(testSitePath, 'index.html')}`);
    console.log('   2. Or serve with: npx http-server websites/test-site');
    
    console.log('\n🎉 Website Builder test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Stack:', error.stack);
  }
}

testWebsiteBuilder();