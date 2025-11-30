#!/usr/bin/env node

// Test Excel integration for Website Builder MCP Server
import fs from 'fs-extra';
import path from 'path';
import XLSX from 'xlsx';

async function createSampleExcelFiles() {
  console.log('📊 Creating sample Excel files for testing...\n');

  const examplesPath = './examples';
  await fs.ensureDir(examplesPath);

  // Sample product catalog data
  const productData = [
    {
      'Product Name': 'Wireless Headphones',
      'Description': 'High-quality wireless headphones with noise cancellation',
      'Price': '$199.99',
      'Category': 'Electronics',
      'In Stock': 'Yes',
      'Image': 'https://via.placeholder.com/300x200/4f46e5/white?text=Headphones'
    },
    {
      'Product Name': 'Smart Watch',
      'Description': 'Feature-rich smartwatch with fitness tracking',
      'Price': '$299.99',
      'Category': 'Electronics', 
      'In Stock': 'Yes',
      'Image': 'https://via.placeholder.com/300x200/059669/white?text=Watch'
    },
    {
      'Product Name': 'Coffee Maker',
      'Description': 'Automatic coffee maker with programmable settings',
      'Price': '$89.99',
      'Category': 'Appliances',
      'In Stock': 'No',
      'Image': 'https://via.placeholder.com/300x200/dc2626/white?text=Coffee'
    },
    {
      'Product Name': 'Laptop Stand',
      'Description': 'Ergonomic adjustable laptop stand for better posture',
      'Price': '$45.99',
      'Category': 'Accessories',
      'In Stock': 'Yes',
      'Image': 'https://via.placeholder.com/300x200/7c3aed/white?text=Stand'
    }
  ];

  // Sample staff directory data
  const staffData = [
    {
      'Name': 'John Smith',
      'Title': 'Software Engineer',
      'Department': 'Engineering',
      'Email': 'john.smith@company.com',
      'Phone': '+1-555-0101',
      'Bio': 'Experienced full-stack developer specializing in AI and web technologies'
    },
    {
      'Name': 'Sarah Johnson',
      'Title': 'Product Manager',
      'Department': 'Product',
      'Email': 'sarah.johnson@company.com',
      'Phone': '+1-555-0102',
      'Bio': 'Product leader with 8+ years experience in tech product development'
    },
    {
      'Name': 'Mike Davis',
      'Title': 'UX Designer',
      'Department': 'Design',
      'Email': 'mike.davis@company.com',
      'Phone': '+1-555-0103',
      'Bio': 'Creative designer focused on user-centered design and accessibility'
    },
    {
      'Name': 'Lisa Chen',
      'Title': 'Data Scientist',
      'Department': 'Analytics',
      'Email': 'lisa.chen@company.com',
      'Phone': '+1-555-0104',
      'Bio': 'ML engineer and data analyst with expertise in predictive modeling'
    }
  ];

  // Sample portfolio data
  const portfolioData = [
    {
      'Project Name': 'E-commerce Platform',
      'Description': 'Full-stack e-commerce solution with payment integration',
      'Technologies': 'React, Node.js, MongoDB, Stripe API',
      'Link': 'https://github.com/example/ecommerce',
      'Status': 'Completed',
      'Year': '2024'
    },
    {
      'Project Name': 'AI Chatbot',
      'Description': 'Intelligent customer service bot using natural language processing',
      'Technologies': 'Python, OpenAI API, FastAPI, Docker',
      'Link': 'https://github.com/example/chatbot',
      'Status': 'In Progress',
      'Year': '2024'
    },
    {
      'Project Name': 'Mobile App',
      'Description': 'Cross-platform mobile app for task management',
      'Technologies': 'React Native, Firebase, Redux',
      'Link': 'https://github.com/example/mobile-app',
      'Status': 'Completed',
      'Year': '2023'
    }
  ];

  // Create Excel files
  const productWB = XLSX.utils.book_new();
  const productWS = XLSX.utils.json_to_sheet(productData);
  XLSX.utils.book_append_sheet(productWB, productWS, 'Products');
  XLSX.writeFile(productWB, path.join(examplesPath, 'sample-products.xlsx'));

  const staffWB = XLSX.utils.book_new();
  const staffWS = XLSX.utils.json_to_sheet(staffData);
  XLSX.utils.book_append_sheet(staffWB, staffWS, 'Staff');
  XLSX.writeFile(staffWB, path.join(examplesPath, 'sample-directory.xlsx'));

  const portfolioWB = XLSX.utils.book_new();
  const portfolioWS = XLSX.utils.json_to_sheet(portfolioData);
  XLSX.utils.book_append_sheet(portfolioWB, portfolioWS, 'Projects');
  XLSX.writeFile(portfolioWB, path.join(examplesPath, 'sample-portfolio.xlsx'));

  console.log('✅ Created sample Excel files:');
  console.log('   📦 sample-products.xlsx (4 products)');
  console.log('   👥 sample-directory.xlsx (4 staff members)');
  console.log('   💼 sample-portfolio.xlsx (3 projects)');
  
  return examplesPath;
}

async function testExcelIntegration() {
  console.log('\\n🧪 Testing Excel Integration...\\n');

  try {
    // Import the website builder (need to import it properly)
    const serverModule = await import('./server.js');
    
    // Since the server runs as MCP, we'll test the Excel processing directly
    console.log('📊 Testing Excel file reading...');
    
    // Test reading the sample files
    const examplesPath = './examples';
    const productFile = path.join(examplesPath, 'sample-products.xlsx');
    
    if (await fs.pathExists(productFile)) {
      const workbook = XLSX.readFile(productFile);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);
      
      console.log('✅ Excel file read successfully');
      console.log(`   📄 Sheet: ${sheetName}`);
      console.log(`   📊 Records: ${data.length}`);
      console.log(`   🔑 Columns: ${Object.keys(data[0]).join(', ')}`);
      
      console.log('\\n📝 Sample record:');
      console.log(JSON.stringify(data[0], null, 2));
      
      console.log('\\n🎉 Excel integration test PASSED!');
      return true;
    } else {
      console.log('❌ Sample Excel file not found');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Excel integration test failed:', error.message);
    return false;
  }
}

async function runTests() {
  console.log('🚀 Website Builder Excel Integration Test\\n');
  
  try {
    // Create sample files
    await createSampleExcelFiles();
    
    // Test Excel integration
    const success = await testExcelIntegration();
    
    if (success) {
      console.log('\\n📋 Next Steps:');
      console.log('   1. Install xlsx dependency: npm install');
      console.log('   2. Start MCP server: npm start');
      console.log('   3. Test with: build_from_excel tool');
      console.log('   4. Example files ready in ./examples/');
    }
    
  } catch (error) {
    console.error('❌ Test suite failed:', error);
  }
}

runTests();