#!/usr/bin/env node

// Direct test of Excel to website generation
import fs from 'fs-extra';
import path from 'path';
import XLSX from 'xlsx';
import Mustache from 'mustache';

async function testExcelWebsiteGeneration() {
  console.log('🧪 Testing Excel → Website Generation...\n');

  try {
    const excelFile = './examples/sample-products.xlsx';
    
    if (!await fs.pathExists(excelFile)) {
      console.log('❌ Sample Excel file not found. Run test-excel.js first.');
      return false;
    }

    // Read Excel file
    console.log('📊 Reading Excel file...');
    const workbook = XLSX.readFile(excelFile);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    console.log(`✅ Loaded ${data.length} products from ${sheetName} sheet`);

    // Generate website
    const siteName = 'excel-product-catalog';
    const sitePath = path.join('./websites', siteName);
    await fs.ensureDir(sitePath);

    // Create base template (simplified)
    const template = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{title}}</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <header>
        <nav><h1>{{title}}</h1></nav>
    </header>
    <main>{{{content}}}</main>
    <footer><p>&copy; 2025 Product Catalog</p></footer>
</body>
</html>`;

    // Generate product catalog HTML
    const products = data.map(product => {
      const slug = product['Product Name'].toLowerCase()
        .replace(/[^a-z0-9 -]/g, '')
        .replace(/\\s+/g, '-');
      
      return `
        <div class="card product-card">
          <img src="${product.Image}" alt="${product['Product Name']}" style="width: 100%; height: 200px; object-fit: cover;">
          <h3>${product['Product Name']}</h3>
          <p>${product.Description}</p>
          <p class="price"><strong>${product.Price}</strong></p>
          <p class="category">Category: ${product.Category}</p>
          <p class="stock">In Stock: ${product['In Stock']}</p>
        </div>`;
    }).join('\\n');

    const catalogContent = `
      <div class="hero">
        <h1>Product Catalog</h1>
        <p>Generated from Excel data - ${data.length} products</p>
      </div>
      <div class="product-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem; margin: 2rem 0;">
        ${products}
      </div>`;

    // Generate HTML
    const html = Mustache.render(template, {
      title: 'Excel Product Catalog',
      content: catalogContent
    });

    // Create CSS
    const css = `
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
header { background: #2c3e50; color: white; padding: 1rem 0; }
nav h1 { text-align: center; font-weight: 300; }
main { max-width: 1200px; margin: 2rem auto; padding: 0 1rem; }
footer { background: #34495e; color: white; text-align: center; padding: 1rem 0; margin-top: 2rem; }
.hero { text-align: center; padding: 4rem 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; margin: -2rem -1rem 2rem -1rem; border-radius: 8px; }
.card { background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); padding: 1.5rem; transition: transform 0.2s; }
.card:hover { transform: translateY(-5px); }
.product-card h3 { color: #2c3e50; margin-bottom: 0.5rem; }
.price { font-size: 1.2em; color: #e74c3c; font-weight: bold; margin: 0.5rem 0; }
.category { color: #7f8c8d; font-size: 0.9em; }
.stock { color: #27ae60; font-weight: 500; }`;

    // Write files
    await fs.writeFile(path.join(sitePath, 'index.html'), html);
    await fs.writeFile(path.join(sitePath, 'styles.css'), css);
    
    // Create site config
    const config = {
      name: siteName,
      title: 'Excel Product Catalog',
      description: `Product catalog generated from Excel data (${data.length} products)`,
      template: 'catalog',
      created: new Date().toISOString(),
      pages: ['index'],
      dataSource: 'excel',
      recordCount: data.length,
      sourceFile: excelFile
    };
    await fs.writeFile(path.join(sitePath, 'site.json'), JSON.stringify(config, null, 2));

    console.log('✅ Website generated successfully!');
    console.log(`📂 Location: ${path.resolve(sitePath)}`);
    console.log(`📄 Files created: index.html, styles.css, site.json`);
    console.log(`🌐 Open: file:///${path.resolve(sitePath, 'index.html').replace(/\\\\/g, '/')}`);

    // Show sample product data
    console.log('\\n📦 Sample Product:');
    console.log(`   Name: ${data[0]['Product Name']}`);
    console.log(`   Price: ${data[0].Price}`);
    console.log(`   Category: ${data[0].Category}`);

    console.log('\\n🎉 Excel → Website generation test PASSED!');
    return true;

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return false;
  }
}

testExcelWebsiteGeneration();