#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import fs from 'fs-extra';
import path from 'path';
import Mustache from 'mustache';
import XLSX from 'xlsx';

// Tool schemas
const CreateSiteSchema = z.object({
  name: z.string().describe('Website name (will be used for folder name)'),
  template: z.enum(['basic', 'portfolio', 'blog', 'landing']).default('basic'),
  title: z.string().describe('Website title'),
  description: z.string().optional().describe('Website description'),
  outputPath: z.string().optional().describe('Output directory (defaults to ./websites)'),
});

const AddPageSchema = z.object({
  siteName: z.string().describe('Website name'),
  pageName: z.string().describe('Page name (e.g., "about", "contact")'),
  title: z.string().describe('Page title'),
  content: z.string().describe('Page content (HTML)'),
  layout: z.string().optional().default('default').describe('Layout template'),
});

const GenerateComponentSchema = z.object({
  type: z.enum(['navbar', 'footer', 'hero', 'card', 'form']),
  props: z.record(z.any()).optional().describe('Component properties'),
  style: z.enum(['modern', 'classic', 'minimal']).default('modern'),
});

const BuildFromExcelSchema = z.object({
  excelFile: z.string().describe('Path to Excel file'),
  sheetName: z.string().optional().describe('Sheet name (defaults to first sheet)'),
  template: z.enum(['catalog', 'directory', 'portfolio', 'blog']).default('catalog'),
  siteName: z.string().describe('Website name'),
  titleColumn: z.string().optional().describe('Column name for titles'),
  outputPath: z.string().optional().describe('Output directory'),
});

class WebsiteBuilderMCP {
  constructor() {
    this.server = new Server(
      {
        name: 'website-builder-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.websitesPath = './websites';
    this.templatesPath = './templates';
    
    this.setupToolHandlers();
    this.setupErrorHandling();
    this.initializeTemplates();
  }

  async initializeTemplates() {
    await fs.ensureDir(this.templatesPath);
    await this.createDefaultTemplates();
  }

  async createDefaultTemplates() {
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
}

.card {
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    padding: 1.5rem;
    margin: 1rem 0;
}`;

    await fs.writeFile(path.join(this.templatesPath, 'base.html'), baseTemplate);
    await fs.writeFile(path.join(this.templatesPath, 'styles.css'), basicCSS);
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'create_website',
            description: 'Create a new website from template',
            inputSchema: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Website name' },
                template: { 
                  type: 'string', 
                  enum: ['basic', 'portfolio', 'blog', 'landing'],
                  default: 'basic'
                },
                title: { type: 'string', description: 'Website title' },
                description: { type: 'string', description: 'Website description' },
                outputPath: { type: 'string', description: 'Output directory' }
              },
              required: ['name', 'title'],
            },
          },
          {
            name: 'add_page',
            description: 'Add a new page to existing website',
            inputSchema: {
              type: 'object',
              properties: {
                siteName: { type: 'string', description: 'Website name' },
                pageName: { type: 'string', description: 'Page name' },
                title: { type: 'string', description: 'Page title' },
                content: { type: 'string', description: 'Page content (HTML)' },
                layout: { type: 'string', default: 'default' }
              },
              required: ['siteName', 'pageName', 'title', 'content'],
            },
          },
          {
            name: 'generate_component',
            description: 'Generate HTML component (navbar, footer, etc.)',
            inputSchema: {
              type: 'object',
              properties: {
                type: { 
                  type: 'string',
                  enum: ['navbar', 'footer', 'hero', 'card', 'form']
                },
                props: { 
                  type: 'object',
                  description: 'Component properties',
                  additionalProperties: true
                },
                style: {
                  type: 'string',
                  enum: ['modern', 'classic', 'minimal'],
                  default: 'modern'
                }
              },
              required: ['type'],
            },
          },
          {
            name: 'list_websites',
            description: 'List all created websites',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'build_from_excel',
            description: 'Build website from Excel data file',
            inputSchema: {
              type: 'object',
              properties: {
                excelFile: { type: 'string', description: 'Path to Excel file' },
                sheetName: { type: 'string', description: 'Sheet name (optional)' },
                template: { 
                  type: 'string',
                  enum: ['catalog', 'directory', 'portfolio', 'blog'],
                  default: 'catalog'
                },
                siteName: { type: 'string', description: 'Website name' },
                titleColumn: { type: 'string', description: 'Column for titles (optional)' },
                outputPath: { type: 'string', description: 'Output directory (optional)' }
              },
              required: ['excelFile', 'siteName'],
            },
          },
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'create_website':
            return await this.handleCreateWebsite(args);
          case 'add_page':
            return await this.handleAddPage(args);
          case 'generate_component':
            return await this.handleGenerateComponent(args);
          case 'list_websites':
            return await this.handleListWebsites(args);
          case 'build_from_excel':
            return await this.handleBuildFromExcel(args);
          default:
            throw new McpError(ErrorCode.MethodNotFound, `Tool "${name}" not found`);
        }
      } catch (error) {
        if (error instanceof McpError) throw error;
        throw new McpError(ErrorCode.InternalError, `Error: ${error.message}`);
      }
    });
  }

  async handleCreateWebsite(args) {
    const parsed = CreateSiteSchema.parse(args);
    const outputPath = parsed.outputPath || this.websitesPath;
    const sitePath = path.join(outputPath, parsed.name);

    await fs.ensureDir(sitePath);

    // Create index.html
    const template = await fs.readFile(path.join(this.templatesPath, 'base.html'), 'utf8');
    const homeContent = this.generateHomeContent(parsed.template, parsed);
    
    const html = Mustache.render(template, {
      title: parsed.title,
      description: parsed.description || `Welcome to ${parsed.title}`,
      content: homeContent
    });

    await fs.writeFile(path.join(sitePath, 'index.html'), html);

    // Copy CSS
    const css = await fs.readFile(path.join(this.templatesPath, 'styles.css'), 'utf8');
    await fs.writeFile(path.join(sitePath, 'styles.css'), css);

    // Create site config
    const config = {
      name: parsed.name,
      title: parsed.title,
      description: parsed.description,
      template: parsed.template,
      created: new Date().toISOString(),
      pages: ['index']
    };
    await fs.writeFile(path.join(sitePath, 'site.json'), JSON.stringify(config, null, 2));

    return {
      content: [
        {
          type: 'text',
          text: `✅ Website "${parsed.name}" created successfully at: ${sitePath}\n\nFiles created:\n- index.html\n- styles.css\n- site.json\n\nYou can open index.html in a browser to view your website.`,
        },
      ],
    };
  }

  generateHomeContent(template, data) {
    switch (template) {
      case 'portfolio':
        return `
        <div class="hero">
          <h1>${data.title}</h1>
          <p>Professional Portfolio</p>
        </div>
        <section class="card">
          <h2>About Me</h2>
          <p>Welcome to my portfolio. Here you'll find my work and experience.</p>
        </section>
        <section class="card">
          <h2>Projects</h2>
          <p>Check out some of my recent projects and accomplishments.</p>
        </section>`;
        
      case 'blog':
        return `
        <div class="hero">
          <h1>${data.title}</h1>
          <p>Latest thoughts and insights</p>
        </div>
        <article class="card">
          <h2>Welcome to My Blog</h2>
          <p>This is where I share my thoughts, experiences, and insights on various topics.</p>
        </article>`;
        
      case 'landing':
        return `
        <div class="hero">
          <h1>${data.title}</h1>
          <p>${data.description || 'Your amazing product or service'}</p>
          <button onclick="alert('Get Started clicked!')">Get Started</button>
        </div>
        <section class="card">
          <h2>Features</h2>
          <p>Discover what makes us special and why you should choose us.</p>
        </section>`;
        
      default: // basic
        return `
        <div class="hero">
          <h1>Welcome to ${data.title}</h1>
          <p>${data.description || 'A simple, clean website'}</p>
        </div>
        <section class="card">
          <h2>About</h2>
          <p>This is a basic website template. Customize this content to make it your own!</p>
        </section>`;
    }
  }

  async handleAddPage(args) {
    const parsed = AddPageSchema.parse(args);
    const sitePath = path.join(this.websitesPath, parsed.siteName);
    
    if (!await fs.pathExists(sitePath)) {
      throw new McpError(ErrorCode.InvalidParams, `Website "${parsed.siteName}" not found`);
    }

    const template = await fs.readFile(path.join(this.templatesPath, 'base.html'), 'utf8');
    const html = Mustache.render(template, {
      title: parsed.title,
      description: `${parsed.title} - ${parsed.siteName}`,
      content: parsed.content
    });

    const filename = `${parsed.pageName}.html`;
    await fs.writeFile(path.join(sitePath, filename), html);

    // Update site config
    const configPath = path.join(sitePath, 'site.json');
    const config = await fs.readJson(configPath);
    if (!config.pages.includes(parsed.pageName)) {
      config.pages.push(parsed.pageName);
      await fs.writeFile(configPath, JSON.stringify(config, null, 2));
    }

    return {
      content: [
        {
          type: 'text',
          text: `✅ Page "${parsed.pageName}" added to website "${parsed.siteName}"\nFile: ${filename}`,
        },
      ],
    };
  }

  async handleGenerateComponent(args) {
    const parsed = GenerateComponentSchema.parse(args);
    const component = this.generateComponent(parsed.type, parsed.props || {}, parsed.style);

    return {
      content: [
        {
          type: 'text',
          text: `Generated ${parsed.type} component (${parsed.style} style):\n\n\`\`\`html\n${component}\n\`\`\``,
        },
      ],
    };
  }

  generateComponent(type, props, style) {
    switch (type) {
      case 'navbar':
        return `<nav class="navbar navbar-${style}">
  <div class="nav-brand">
    <h1>${props.title || 'Brand'}</h1>
  </div>
  <div class="nav-links">
    <a href="index.html">Home</a>
    <a href="about.html">About</a>
    <a href="contact.html">Contact</a>
  </div>
</nav>`;

      case 'hero':
        return `<section class="hero hero-${style}">
  <div class="hero-content">
    <h1>${props.title || 'Hero Title'}</h1>
    <p>${props.subtitle || 'Hero subtitle description'}</p>
    <button class="btn btn-primary">${props.cta || 'Call to Action'}</button>
  </div>
</section>`;

      case 'card':
        return `<div class="card card-${style}">
  <div class="card-header">
    <h3>${props.title || 'Card Title'}</h3>
  </div>
  <div class="card-body">
    <p>${props.content || 'Card content goes here'}</p>
  </div>
  <div class="card-footer">
    <button class="btn">${props.action || 'Learn More'}</button>
  </div>
</div>`;

      case 'footer':
        return `<footer class="footer footer-${style}">
  <div class="footer-content">
    <p>&copy; ${new Date().getFullYear()} ${props.company || 'Your Company'}. All rights reserved.</p>
    <div class="footer-links">
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a>
    </div>
  </div>
</footer>`;

      case 'form':
        return `<form class="form form-${style}">
  <div class="form-group">
    <label for="name">Name</label>
    <input type="text" id="name" name="name" required>
  </div>
  <div class="form-group">
    <label for="email">Email</label>
    <input type="email" id="email" name="email" required>
  </div>
  <div class="form-group">
    <label for="message">Message</label>
    <textarea id="message" name="message" rows="4" required></textarea>
  </div>
  <button type="submit" class="btn btn-primary">Submit</button>
</form>`;

      default:
        return `<div class="component">\n  <!-- ${type} component -->\n</div>`;
    }
  }

  async handleListWebsites(args) {
    await fs.ensureDir(this.websitesPath);
    const websites = [];
    const dirs = await fs.readdir(this.websitesPath, { withFileTypes: true });

    for (const dir of dirs.filter(d => d.isDirectory())) {
      const configPath = path.join(this.websitesPath, dir.name, 'site.json');
      if (await fs.pathExists(configPath)) {
        const config = await fs.readJson(configPath);
        websites.push({
          name: dir.name,
          ...config,
          path: path.join(this.websitesPath, dir.name)
        });
      }
    }

    return {
      content: [
        {
          type: 'text',
          text: `Created websites:\n\n${JSON.stringify(websites, null, 2)}`,
        },
      ],
    };
  }

  async handleBuildFromExcel(args) {
    const parsed = BuildFromExcelSchema.parse(args);
    
    if (!await fs.pathExists(parsed.excelFile)) {
      throw new McpError(ErrorCode.InvalidParams, `Excel file not found: ${parsed.excelFile}`);
    }

    try {
      // Read Excel file
      const workbook = XLSX.readFile(parsed.excelFile);
      const sheetName = parsed.sheetName || workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      if (data.length === 0) {
        throw new McpError(ErrorCode.InvalidParams, 'Excel file contains no data');
      }

      // Generate website based on template and data
      const result = await this.generateWebsiteFromExcelData(data, parsed);
      
      return {
        content: [
          {
            type: 'text',
            text: result,
          },
        ],
      };
    } catch (error) {
      if (error instanceof McpError) throw error;
      throw new McpError(ErrorCode.InternalError, `Excel processing error: ${error.message}`);
    }
  }

  async generateWebsiteFromExcelData(data, config) {
    const outputPath = config.outputPath || this.websitesPath;
    const sitePath = path.join(outputPath, config.siteName);
    await fs.ensureDir(sitePath);

    // Detect columns
    const columns = Object.keys(data[0]);
    const titleColumn = config.titleColumn || columns.find(col => 
      col.toLowerCase().includes('name') || 
      col.toLowerCase().includes('title') ||
      col.toLowerCase().includes('product')
    ) || columns[0];

    let generatedPages = [];
    let siteConfig = {
      name: config.siteName,
      template: config.template,
      created: new Date().toISOString(),
      pages: ['index'],
      dataSource: 'excel',
      recordCount: data.length
    };

    switch (config.template) {
      case 'catalog':
        generatedPages = await this.generateCatalogSite(data, sitePath, titleColumn, columns);
        siteConfig.title = `${config.siteName} - Product Catalog`;
        siteConfig.description = `Product catalog generated from Excel data (${data.length} items)`;
        break;
      case 'directory':
        generatedPages = await this.generateDirectorySite(data, sitePath, titleColumn, columns);
        siteConfig.title = `${config.siteName} - Directory`;
        siteConfig.description = `Directory generated from Excel data (${data.length} entries)`;
        break;
      case 'portfolio':
        generatedPages = await this.generatePortfolioFromExcel(data, sitePath, titleColumn, columns);
        siteConfig.title = `${config.siteName} - Portfolio`;
        siteConfig.description = `Portfolio generated from Excel data (${data.length} projects)`;
        break;
      default:
        generatedPages = await this.generateBasicDataSite(data, sitePath, titleColumn, columns);
        siteConfig.title = config.siteName;
        siteConfig.description = `Website generated from Excel data`;
    }

    siteConfig.pages = siteConfig.pages.concat(generatedPages);
    
    // Copy CSS
    const css = await fs.readFile(path.join(this.templatesPath, 'styles.css'), 'utf8');
    await fs.writeFile(path.join(sitePath, 'styles.css'), css);
    
    // Save site config
    await fs.writeFile(path.join(sitePath, 'site.json'), JSON.stringify(siteConfig, null, 2));

    return `✅ Website "${config.siteName}" generated from Excel data!\n\nTemplate: ${config.template}\nRecords processed: ${data.length}\nPages created: ${siteConfig.pages.length}\nLocation: ${sitePath}\n\nColumns detected: ${columns.join(', ')}\nTitle column: ${titleColumn}`;
  }

  async generateCatalogSite(data, sitePath, titleColumn, columns) {
    const template = await fs.readFile(path.join(this.templatesPath, 'base.html'), 'utf8');
    
    // Generate index page with product grid
    const indexContent = this.generateCatalogIndex(data, titleColumn, columns);
    const indexHtml = Mustache.render(template, {
      title: 'Product Catalog',
      description: 'Browse our products',
      content: indexContent
    });
    await fs.writeFile(path.join(sitePath, 'index.html'), indexHtml);
    
    // Generate individual product pages
    const productPages = [];
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      const slug = this.createSlug(item[titleColumn]);
      const productContent = this.generateProductPage(item, columns);
      const productHtml = Mustache.render(template, {
        title: item[titleColumn],
        description: item.description || item[titleColumn],
        content: productContent
      });
      
      await fs.writeFile(path.join(sitePath, `${slug}.html`), productHtml);
      productPages.push(slug);
    }
    
    return productPages;
  }

  async generateDirectorySite(data, sitePath, titleColumn, columns) {
    const template = await fs.readFile(path.join(this.templatesPath, 'base.html'), 'utf8');
    
    // Generate index page with directory listing
    const indexContent = this.generateDirectoryIndex(data, titleColumn, columns);
    const indexHtml = Mustache.render(template, {
      title: 'Staff Directory',
      description: 'Meet our team',
      content: indexContent
    });
    await fs.writeFile(path.join(sitePath, 'index.html'), indexHtml);
    
    // Generate individual profile pages
    const profilePages = [];
    for (let i = 0; i < data.length; i++) {
      const person = data[i];
      const slug = this.createSlug(person[titleColumn]);
      const profileContent = this.generateProfilePage(person, columns);
      const profileHtml = Mustache.render(template, {
        title: person[titleColumn],
        description: `Profile for ${person[titleColumn]}`,
        content: profileContent
      });
      
      await fs.writeFile(path.join(sitePath, `${slug}.html`), profileHtml);
      profilePages.push(slug);
    }
    
    return profilePages;
  }

  async generatePortfolioFromExcel(data, sitePath, titleColumn, columns) {
    const template = await fs.readFile(path.join(this.templatesPath, 'base.html'), 'utf8');
    
    const indexContent = this.generatePortfolioIndex(data, titleColumn, columns);
    const indexHtml = Mustache.render(template, {
      title: 'Portfolio',
      description: 'My work and projects',
      content: indexContent
    });
    await fs.writeFile(path.join(sitePath, 'index.html'), indexHtml);
    
    return [];
  }

  async generateBasicDataSite(data, sitePath, titleColumn, columns) {
    const template = await fs.readFile(path.join(this.templatesPath, 'base.html'), 'utf8');
    
    const indexContent = this.generateBasicDataIndex(data, titleColumn, columns);
    const indexHtml = Mustache.render(template, {
      title: 'Data Website',
      description: 'Data from Excel',
      content: indexContent
    });
    await fs.writeFile(path.join(sitePath, 'index.html'), indexHtml);
    
    return [];
  }

  createSlug(text) {
    return text.toLowerCase()
      .replace(/[^a-z0-9 -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
  }

  generateCatalogIndex(data, titleColumn, columns) {
    const items = data.map(item => {
      const slug = this.createSlug(item[titleColumn]);
      const priceColumn = columns.find(col => col.toLowerCase().includes('price'));
      const imageColumn = columns.find(col => col.toLowerCase().includes('image') || col.toLowerCase().includes('photo'));
      const descColumn = columns.find(col => col.toLowerCase().includes('desc') || col.toLowerCase().includes('summary'));
      
      return `
        <div class="card product-card">
          ${imageColumn && item[imageColumn] ? `<img src="${item[imageColumn]}" alt="${item[titleColumn]}" style="width: 100%; height: 200px; object-fit: cover;">` : ''}
          <h3><a href="${slug}.html">${item[titleColumn]}</a></h3>
          ${descColumn ? `<p>${item[descColumn]}</p>` : ''}
          ${priceColumn ? `<p class="price"><strong>${item[priceColumn]}</strong></p>` : ''}
          <a href="${slug}.html" class="btn">View Details</a>
        </div>`;
    }).join('\n');
    
    return `
      <div class="hero">
        <h1>Product Catalog</h1>
        <p>Browse our ${data.length} products</p>
      </div>
      <div class="product-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem; margin: 2rem 0;">
        ${items}
      </div>`;
  }

  generateProductPage(item, columns) {
    const details = columns.map(col => {
      if (item[col] && item[col] !== '') {
        return `<p><strong>${col}:</strong> ${item[col]}</p>`;
      }
      return '';
    }).filter(Boolean).join('\n');
    
    return `
      <div class="hero">
        <h1>${item[Object.keys(item)[0]]}</h1>
        <a href="index.html" class="btn">← Back to Catalog</a>
      </div>
      <div class="card">
        <h2>Product Details</h2>
        ${details}
      </div>`;
  }

  generateDirectoryIndex(data, titleColumn, columns) {
    const items = data.map(person => {
      const slug = this.createSlug(person[titleColumn]);
      const titleCol = columns.find(col => col.toLowerCase().includes('title') || col.toLowerCase().includes('position'));
      const emailCol = columns.find(col => col.toLowerCase().includes('email'));
      const phoneCol = columns.find(col => col.toLowerCase().includes('phone'));
      
      return `
        <div class="card person-card">
          <h3><a href="${slug}.html">${person[titleColumn]}</a></h3>
          ${titleCol ? `<p class="title">${person[titleCol]}</p>` : ''}
          ${emailCol ? `<p>📧 ${person[emailCol]}</p>` : ''}
          ${phoneCol ? `<p>📞 ${person[phoneCol]}</p>` : ''}
          <a href="${slug}.html" class="btn">View Profile</a>
        </div>`;
    }).join('\n');
    
    return `
      <div class="hero">
        <h1>Staff Directory</h1>
        <p>Meet our team of ${data.length} members</p>
      </div>
      <div class="directory-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem; margin: 2rem 0;">
        ${items}
      </div>`;
  }

  generateProfilePage(person, columns) {
    const details = columns.map(col => {
      if (person[col] && person[col] !== '') {
        return `<p><strong>${col}:</strong> ${person[col]}</p>`;
      }
      return '';
    }).filter(Boolean).join('\n');
    
    return `
      <div class="hero">
        <h1>${person[Object.keys(person)[0]]}</h1>
        <a href="index.html" class="btn">← Back to Directory</a>
      </div>
      <div class="card">
        <h2>Profile Information</h2>
        ${details}
      </div>`;
  }

  generatePortfolioIndex(data, titleColumn, columns) {
    const projects = data.map(project => {
      const techCol = columns.find(col => col.toLowerCase().includes('tech') || col.toLowerCase().includes('skill'));
      const linkCol = columns.find(col => col.toLowerCase().includes('link') || col.toLowerCase().includes('url'));
      const descCol = columns.find(col => col.toLowerCase().includes('desc'));
      
      return `
        <div class="card project-card">
          <h3>${project[titleColumn]}</h3>
          ${descCol ? `<p>${project[descCol]}</p>` : ''}
          ${techCol ? `<p><strong>Technologies:</strong> ${project[techCol]}</p>` : ''}
          ${linkCol ? `<a href="${project[linkCol]}" target="_blank" class="btn">View Project</a>` : ''}
        </div>`;
    }).join('\n');
    
    return `
      <div class="hero">
        <h1>Portfolio</h1>
        <p>Showcasing ${data.length} projects</p>
      </div>
      <div class="portfolio-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem; margin: 2rem 0;">
        ${projects}
      </div>`;
  }

  generateBasicDataIndex(data, titleColumn, columns) {
    const rows = data.map(item => {
      const cells = columns.map(col => `<td>${item[col] || ''}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('\n');
    
    const headers = columns.map(col => `<th>${col}</th>`).join('');
    
    return `
      <div class="hero">
        <h1>Data Overview</h1>
        <p>Displaying ${data.length} records</p>
      </div>
      <div class="card">
        <table style="width: 100%; border-collapse: collapse; margin: 1rem 0;">
          <thead>
            <tr>${headers}</tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>`;
  }

  setupErrorHandling() {
    this.server.onerror = (error) => {
      console.error('[MCP Error]', error);
    };

    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Website Builder MCP Server running on stdio');
  }
}

const server = new WebsiteBuilderMCP();
server.run().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});