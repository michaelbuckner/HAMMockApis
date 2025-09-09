const express = require('express');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const router = express.Router();

// Load ASN CSV data for realistic asset information
let asnAssets = [];
let mockDeviceHubAssets = [];

// Load CSV data on startup
const csvPath = path.join(__dirname, '../../NYC_Chromebook_ASN_Import_350K.csv');
if (fs.existsSync(csvPath)) {
  fs.createReadStream(csvPath)
    .pipe(csv())
    .on('data', (row) => {
      asnAssets.push({
        serialNumber: row['Serial'],
        assetTag: row['Asset tag'],
        modelId: row['Model id'],
        manufacturer: row['Manufacturer'],
        poNumber: row['Purchase order number'],
        vendor: row['Vendor'],
        shipDate: row['Ship date'],
        orderDate: row['Order date'],
        svcContractEndDate: row['SVC contract end date'],
        quantity: parseInt(row['Quantity']) || 1,
        trackingNumber: row['Tracking number'],
        carrier: row['Carrier'],
        shipToAddress: {
          street: row['Ship to address street'],
          city: row['Ship to address city'],
          state: row['Ship to address state'],
          zip: row['Ship to address zip']
        }
      });
    })
    .on('end', () => {
      console.log(`DeviceHub: Loaded ${asnAssets.length} assets from ASN CSV`);
      // Generate mock assets AFTER CSV is loaded
      mockDeviceHubAssets = generateDeviceHubAssets();
      console.log(`DeviceHub: Generated ${mockDeviceHubAssets.length} mock assets`);
    });
} else {
  // Generate mock assets without ASN data if CSV doesn't exist
  mockDeviceHubAssets = generateDeviceHubAssets();
}

// Enhanced asset data with comprehensive specifications
const generateDeviceHubAssets = () => {
  const assets = [];
  const departments = ['Technology', 'Administration', 'Curriculum', 'Special Education', 'English Language Arts', 'Mathematics', 'Science', 'Social Studies'];
  const buildings = ['PS 123', 'MS 456', 'HS 789', 'Administrative Building', 'Technology Center'];
  const statuses = ['Active', 'In Transit', 'Repair', 'Retired', 'Lost/Stolen', 'Pending Deployment'];
  const lifecycleStages = ['New', 'Active', 'Aging', 'End of Life', 'Disposed'];
  const networkTypes = [
    { type: 'WiFi', standard: '802.11ac', speed: '867 Mbps' },
    { type: 'WiFi', standard: '802.11ax', speed: '1.2 Gbps' },
    { type: 'Ethernet', standard: '1000BASE-T', speed: '1 Gbps' }
  ];

  // Generate assets from ASN data (Chromebooks)
  for (let i = 0; i < Math.min(asnAssets.length, 2000); i++) {
    const asnAsset = asnAssets[i];
    const assetId = `DH-${asnAsset.assetTag || String(i + 1).padStart(6, '0')}`;
    const deploymentDate = new Date(asnAsset.orderDate || '2024-01-15');
    const lastAuditDate = new Date();
    lastAuditDate.setDate(lastAuditDate.getDate() - Math.floor(Math.random() * 90));
    
    // Generate WiFi and Ethernet MAC addresses
    const wifiMac = generateMacAddress();
    const ethernetMac = generateMacAddress();
    
    const asset = {
      assetId: assetId,
      deviceId: uuidv4(),
      assetTag: asnAsset.assetTag,
      serialNumber: asnAsset.serialNumber,
      manufacturer: asnAsset.manufacturer || 'Google',
      model: asnAsset.modelId || 'Chromebook',
      modelNumber: asnAsset.modelId,
      category: 'Chromebook',
      subCategory: 'Student Device',
      status: statuses[Math.floor(Math.random() * statuses.length)],
      condition: getRandomCondition(),
      
      // Location Information
      location: {
        building: buildings[Math.floor(Math.random() * buildings.length)],
        floor: `Floor ${Math.floor(Math.random() * 4) + 1}`,
        room: `Room ${Math.floor(Math.random() * 50) + 101}`,
        department: departments[Math.floor(Math.random() * departments.length)],
        zone: `Zone-${String.fromCharCode(65 + Math.floor(Math.random() * 5))}`,
        coordinates: {
          latitude: 40.7128 + (Math.random() - 0.5) * 0.1,
          longitude: -74.0060 + (Math.random() - 0.5) * 0.1
        }
      },
      
      // Assignment Information
      assignedTo: {
        employeeId: `STU-${String(i + 1).padStart(6, '0')}`,
        name: generateStudentName(),
        email: `student${i + 1}@nycdoe.edu`,
        department: departments[Math.floor(Math.random() * departments.length)],
        title: 'Student',
        grade: `Grade ${Math.floor(Math.random() * 8) + 5}`, // Grades 5-12
        studentId: `NYC${String(i + 1).padStart(8, '0')}`,
        schoolYear: '2024-2025'
      },
      
      // Purchase and Financial Information
      purchaseInfo: {
        purchaseDate: asnAsset.orderDate,
        purchasePrice: getChromebookPrice(),
        vendor: asnAsset.vendor || 'Google',
        poNumber: asnAsset.poNumber,
        warrantyExpiration: asnAsset.svcContractEndDate,
        maintenanceContract: asnAsset.svcContractEndDate ? 'Active' : 'None',
        fundingSource: 'Title I Federal Grant',
        costCenter: 'CC-TECH-2024',
        budgetCode: 'BUD-CHROMEBOOK'
      },
      
      // Shipping Information
      shippingInfo: {
        shipDate: asnAsset.shipDate,
        carrier: asnAsset.carrier,
        trackingNumber: asnAsset.trackingNumber,
        shipToAddress: asnAsset.shipToAddress,
        receivedDate: asnAsset.shipDate ? calculateReceivedDate(asnAsset.shipDate) : null,
        receivedBy: 'IT Asset Management',
        shippingCost: Math.floor(Math.random() * 50) + 10
      },
      
      // Technical Specifications (Chromebook-specific)
      specifications: {
        processor: getChromebookProcessor(),
        memory: getChromebookMemory(),
        storage: getChromebookStorage(),
        display: getChromebookDisplay(),
        graphics: 'Integrated Graphics',
        operatingSystem: 'ChromeOS',
        osVersion: getChromebookOSVersion(),
        screenSize: getChromebookScreenSize(),
        resolution: getChromebookResolution(),
        touchscreen: Math.random() > 0.7,
        convertible: Math.random() > 0.8,
        batteryLife: `${Math.floor(Math.random() * 4) + 8} hours`,
        weight: `${(Math.random() * 1.5 + 2.5).toFixed(1)} lbs`,
        dimensions: getChromebookDimensions(),
        ports: getChromebookPorts(),
        networkInterfaces: [
          { 
            type: 'WiFi', 
            macAddress: wifiMac,
            standard: '802.11ac',
            speed: '867 Mbps',
            antenna: '2x2 MIMO'
          },
          { 
            type: 'Bluetooth', 
            version: '5.0',
            status: 'Active'
          }
        ],
        sensors: ['Accelerometer', 'Gyroscope', 'Ambient Light Sensor'],
        camera: {
          front: '720p HD',
          rear: 'None'
        },
        audio: {
          speakers: '2x 2W Stereo Speakers',
          microphone: 'Dual Array Microphone',
          audioJack: '3.5mm Combo'
        }
      },
      
      // Compliance and Security
      compliance: {
        lastAuditDate: lastAuditDate.toISOString().split('T')[0],
        nextAuditDate: new Date(lastAuditDate.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        complianceStatus: getComplianceStatus(),
        securityPatches: 'Auto-Update Enabled',
        antivirusStatus: 'ChromeOS Built-in Security',
        encryptionStatus: 'Full Disk Encryption',
        managementConsole: 'Google Admin Console',
        policiesApplied: getChromebookPolicies(),
        lastPolicyUpdate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        restrictionLevel: getRestrictionLevel(),
        contentFiltering: 'GoGuardian Enabled',
        screenTimeTracking: true
      },
      
      // Lifecycle Management
      lifecycle: {
        deploymentDate: deploymentDate.toISOString().split('T')[0],
        expectedRefreshDate: calculateRefreshDate(deploymentDate).toISOString().split('T')[0],
        lifecycleStage: lifecycleStages[Math.floor(Math.random() * lifecycleStages.length)],
        depreciationSchedule: '4 years straight-line',
        currentBookValue: calculateDepreciation(getChromebookPrice(), deploymentDate),
        disposalMethod: 'Certified Data Destruction + Recycling',
        sustainabilityRating: getChromebookSustainabilityRating()
      },
      
      // Maintenance and Support
      maintenance: {
        lastMaintenanceDate: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        nextMaintenanceDate: new Date(Date.now() + (90 + Math.random() * 90) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        maintenanceType: 'Preventive',
        issueHistory: generateMaintenanceHistory(),
        supportTier: 'Standard Educational Support',
        supportContact: 'nycdoe-tech-support@schools.nyc.gov',
        remoteManagementEnabled: true,
        lastHealthCheck: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
      },
      
      // Usage Analytics
      usage: {
        averageDailyUsage: `${Math.floor(Math.random() * 6) + 2} hours`,
        lastLoginDate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        loginCount: Math.floor(Math.random() * 1000) + 100,
        applicationUsage: getChromebookApplicationUsage(),
        bandwidthUsage: {
          daily: `${Math.floor(Math.random() * 500) + 100} MB`,
          monthly: `${Math.floor(Math.random() * 10) + 5} GB`
        },
        screenTimeToday: `${Math.floor(Math.random() * 8) + 1} hours ${Math.floor(Math.random() * 60)} minutes`,
        productivityScore: Math.floor(Math.random() * 100) + 1
      },
      
      // Integration IDs
      integrationIds: {
        intuneDeviceId: uuidv4(),
        googleAdminDeviceId: uuidv4(),
        assetTrackingId: assetId,
        serviceNowCIId: null, // Will be populated by ServiceNow identification engine
        inventorySystemId: `INV-${asnAsset.assetTag || String(i + 1).padStart(6, '0')}`,
        barcodeId: generateBarcode(asnAsset.assetTag || String(i + 1).padStart(6, '0')),
        rfidTag: generateRFID()
      },
      
      // Metadata
      lastUpdated: new Date().toISOString(),
      createdDate: deploymentDate.toISOString(),
      dataSource: 'ASN Import + DeviceHub Enhancement',
      version: '2.0',
      customFields: {
        educationalProgram: getEducationalProgram(),
        gradeLevel: getGradeLevel(),
        specialNeeds: Math.random() > 0.85,
        homeUse: Math.random() > 0.3,
        insuranceCoverage: 'Comprehensive Device Protection Plan'
      }
    };
    
    assets.push(asset);
  }
  
  // Add some non-Chromebook devices for variety (Teacher devices, etc.)
  const nonChromebookDevices = [
    { type: 'Laptop', models: ['MacBook Air', 'Dell Latitude 5520', 'HP EliteBook 840'], category: 'Teacher Device' },
    { type: 'Desktop', models: ['iMac 24"', 'Dell OptiPlex 7090', 'HP Elite Slice'], category: 'Admin Workstation' },
    { type: 'Tablet', models: ['iPad Air', 'Surface Pro 8', 'Galaxy Tab S8'], category: 'Mobile Learning' },
    { type: 'Interactive Display', models: ['SMART Board MX075', 'Promethean ActivPanel', 'ViewSonic IFP7550'], category: 'Classroom Technology' }
  ];
  
  for (let i = 0; i < 50; i++) {
    const deviceType = nonChromebookDevices[Math.floor(Math.random() * nonChromebookDevices.length)];
    const model = deviceType.models[Math.floor(Math.random() * deviceType.models.length)];
    const assetId = `DH-MISC-${String(i + 1).padStart(4, '0')}`;
    
    assets.push(generateNonChromebookAsset(assetId, deviceType.type, model, deviceType.category, i));
  }
  
  return assets;
};

// Helper functions
function generateMacAddress() {
  const hexDigits = '0123456789ABCDEF';
  let mac = '';
  for (let i = 0; i < 6; i++) {
    if (i > 0) mac += ':';
    mac += hexDigits[Math.floor(Math.random() * 16)];
    mac += hexDigits[Math.floor(Math.random() * 16)];
  }
  return mac;
}

function generateStudentName() {
  const firstNames = ['Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Avery', 'Quinn', 'Blake', 'Cameron'];
  const lastNames = ['Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez'];
  return `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
}

function getRandomCondition() {
  const conditions = ['Excellent', 'Good', 'Fair', 'Poor'];
  const weights = [0.4, 0.4, 0.15, 0.05]; // Most devices in good condition
  const random = Math.random();
  let sum = 0;
  for (let i = 0; i < conditions.length; i++) {
    sum += weights[i];
    if (random <= sum) return conditions[i];
  }
  return conditions[0];
}

function getChromebookPrice() {
  // Typical Chromebook prices for education
  const priceRanges = [299, 349, 399, 449, 499];
  return priceRanges[Math.floor(Math.random() * priceRanges.length)];
}

function calculateReceivedDate(shipDate) {
  const shipped = new Date(shipDate);
  const received = new Date(shipped);
  received.setDate(shipped.getDate() + Math.floor(Math.random() * 7) + 1); // 1-7 days shipping
  return received.toISOString().split('T')[0];
}

function getChromebookProcessor() {
  const processors = [
    'MediaTek Kompanio 520',
    'Intel Celeron N4500',
    'Intel Celeron N5100',
    'AMD A6-9220C',
    'Qualcomm Snapdragon 7c Gen 2'
  ];
  return processors[Math.floor(Math.random() * processors.length)];
}

function getChromebookMemory() {
  const memOptions = ['4GB LPDDR4', '4GB DDR4', '8GB LPDDR4'];
  return memOptions[Math.floor(Math.random() * memOptions.length)];
}

function getChromebookStorage() {
  const storageOptions = ['32GB eMMC', '64GB eMMC', '128GB SSD'];
  return storageOptions[Math.floor(Math.random() * storageOptions.length)];
}

function getChromebookDisplay() {
  const displays = ['11.6" HD', '13.3" FHD', '14" FHD', '15.6" FHD'];
  return displays[Math.floor(Math.random() * displays.length)];
}

function getChromebookOSVersion() {
  const versions = ['ChromeOS 118.0.5993.89', 'ChromeOS 119.0.6045.105', 'ChromeOS 120.0.6099.71'];
  return versions[Math.floor(Math.random() * versions.length)];
}

function getChromebookScreenSize() {
  return Math.random() > 0.5 ? '11.6 inches' : '14 inches';
}

function getChromebookResolution() {
  return Math.random() > 0.3 ? '1366 x 768' : '1920 x 1080';
}

function getChromebookDimensions() {
  const dims = [
    '11.35" x 7.99" x 0.7"',
    '12.76" x 8.86" x 0.67"',
    '12.85" x 8.94" x 0.63"'
  ];
  return dims[Math.floor(Math.random() * dims.length)];
}

function getChromebookPorts() {
  const portOptions = [
    ['2x USB-C', '1x 3.5mm Audio'],
    ['2x USB-C', '1x USB-A', '1x 3.5mm Audio'],
    ['1x USB-C', '2x USB-A', '1x 3.5mm Audio', '1x MicroSD']
  ];
  return portOptions[Math.floor(Math.random() * portOptions.length)];
}

function getComplianceStatus() {
  const statuses = ['Compliant', 'Warning', 'Non-Compliant'];
  const weights = [0.8, 0.15, 0.05];
  const random = Math.random();
  let sum = 0;
  for (let i = 0; i < statuses.length; i++) {
    sum += weights[i];
    if (random <= sum) return statuses[i];
  }
  return statuses[0];
}

function getChromebookPolicies() {
  return [
    'Student Device Policy',
    'Web Content Filtering',
    'App Installation Restrictions',
    'Screen Time Limits',
    'Safe Browsing Enforced',
    'Extension Whitelist',
    'Print Restrictions',
    'USB/External Device Policy'
  ];
}

function getRestrictionLevel() {
  const levels = ['Basic', 'Standard', 'Strict'];
  return levels[Math.floor(Math.random() * levels.length)];
}

function calculateRefreshDate(deploymentDate) {
  const refresh = new Date(deploymentDate);
  refresh.setFullYear(refresh.getFullYear() + 4); // 4-year refresh cycle
  return refresh;
}

function calculateDepreciation(originalPrice, deploymentDate) {
  const yearsOld = (new Date() - new Date(deploymentDate)) / (365 * 24 * 60 * 60 * 1000);
  const annualDepreciation = originalPrice / 4; // 4-year depreciation
  const currentValue = Math.max(0, originalPrice - (annualDepreciation * yearsOld));
  return Math.round(currentValue * 100) / 100;
}

function getChromebookSustainabilityRating() {
  return {
    epaStarRating: Math.floor(Math.random() * 5) + 1,
    energyEfficiency: 'ENERGY STAR Certified',
    recyclableContent: '85%',
    endOfLifeProgram: 'Google Take Back Program'
  };
}

function generateMaintenanceHistory() {
  const issues = ['Screen cleaning', 'Keyboard key replacement', 'Battery calibration', 'Software reset', 'Network connectivity issue'];
  const history = [];
  const numIssues = Math.floor(Math.random() * 3);
  
  for (let i = 0; i < numIssues; i++) {
    history.push({
      date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      issue: issues[Math.floor(Math.random() * issues.length)],
      resolution: 'Resolved',
      cost: Math.floor(Math.random() * 50) + 10,
      technician: 'IT Support'
    });
  }
  
  return history;
}

function getChromebookApplicationUsage() {
  return [
    { app: 'Google Classroom', usage: '45%' },
    { app: 'Google Docs', usage: '25%' },
    { app: 'Google Slides', usage: '15%' },
    { app: 'Khan Academy', usage: '10%' },
    { app: 'Other Educational Apps', usage: '5%' }
  ];
}

function getEducationalProgram() {
  const programs = ['General Education', 'Special Education', 'English Language Learner', 'Gifted & Talented'];
  return programs[Math.floor(Math.random() * programs.length)];
}

function getGradeLevel() {
  return `Grade ${Math.floor(Math.random() * 8) + 5}`; // Grades 5-12
}

function generateBarcode(assetTag) {
  return `*${assetTag}*`;
}

function generateRFID() {
  return Array.from({length: 12}, () => Math.floor(Math.random() * 16).toString(16).toUpperCase()).join('');
}

function generateNonChromebookAsset(assetId, type, model, category, index) {
  return {
    assetId: assetId,
    deviceId: uuidv4(),
    assetTag: assetId.replace('DH-', 'AT-'),
    serialNumber: `SN-${type.toUpperCase()}-${String(index + 1).padStart(6, '0')}`,
    manufacturer: getManufacturerForModel(model),
    model: model,
    category: type,
    subCategory: category,
    status: 'Active',
    condition: getRandomCondition(),
    
    location: {
      building: 'Administrative Building',
      floor: 'Floor 2',
      room: `Office ${Math.floor(Math.random() * 20) + 200}`,
      department: 'Administration'
    },
    
    assignedTo: {
      employeeId: `TCH-${String(index + 1).padStart(6, '0')}`,
      name: generateStudentName(),
      email: `teacher${index + 1}@nycdoe.edu`,
      department: 'Administration',
      title: 'Teacher'
    },
    
    purchaseInfo: {
      purchaseDate: new Date(2024, Math.floor(Math.random() * 9), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
      purchasePrice: getPriceForDevice(type),
      vendor: getManufacturerForModel(model),
      poNumber: `PO-2024-${String(index + 1000).padStart(6, '0')}`,
      warrantyExpiration: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    },
    
    specifications: getSpecsForDevice(type, model),
    
    compliance: {
      lastAuditDate: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      complianceStatus: getComplianceStatus(),
      securityPatches: 'Up to Date'
    },
    
    lifecycle: {
      deploymentDate: new Date(2024, Math.floor(Math.random() * 9), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
      lifecycleStage: 'Active'
    },
    
    lastUpdated: new Date().toISOString(),
    dataSource: 'DeviceHub Manual Entry'
  };
}

function getManufacturerForModel(model) {
  if (model.includes('MacBook') || model.includes('iMac') || model.includes('iPad')) return 'Apple';
  if (model.includes('Dell')) return 'Dell';
  if (model.includes('HP')) return 'HP';
  if (model.includes('Surface')) return 'Microsoft';
  if (model.includes('Galaxy')) return 'Samsung';
  if (model.includes('SMART')) return 'SMART Technologies';
  if (model.includes('Promethean')) return 'Promethean';
  if (model.includes('ViewSonic')) return 'ViewSonic';
  return 'Unknown';
}

function getPriceForDevice(type) {
  const prices = {
    'Laptop': Math.floor(Math.random() * 1000) + 800,
    'Desktop': Math.floor(Math.random() * 800) + 600,
    'Tablet': Math.floor(Math.random() * 600) + 300,
    'Interactive Display': Math.floor(Math.random() * 3000) + 2000
  };
  return prices[type] || 500;
}

function getSpecsForDevice(type, model) {
  // Simplified specs for non-Chromebook devices
  return {
    processor: type === 'Interactive Display' ? 'ARM Cortex-A72' : 'Intel Core i5',
    memory: type === 'Interactive Display' ? '4GB' : '16GB DDR4',
    storage: type === 'Interactive Display' ? '32GB' : '512GB SSD',
    display: type === 'Interactive Display' ? '75" 4K UHD Touch' : '13.3" Retina',
    operatingSystem: model.includes('Mac') || model.includes('iPad') ? 'macOS/iOS' : 'Windows 11',
    networkInterfaces: [
      { type: 'WiFi', macAddress: generateMacAddress() },
      { type: 'Ethernet', macAddress: generateMacAddress() }
    ]
  };
}

// Mock assets are now generated asynchronously after CSV load

// API Routes

// GET /assets - List all assets with filtering and pagination
router.get('/assets', (req, res) => {
  const { 
    page = 1, 
    limit = 50, 
    status, 
    category, 
    department, 
    building, 
    manufacturer,
    assignee,
    serialNumber,
    assetTag,
    search
  } = req.query;
  
  let filteredAssets = [...mockDeviceHubAssets];
  
  // Apply filters
  if (status) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.status.toLowerCase() === status.toLowerCase()
    );
  }
  
  if (category) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.category.toLowerCase().includes(category.toLowerCase()) ||
      asset.subCategory.toLowerCase().includes(category.toLowerCase())
    );
  }
  
  if (department) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.assignedTo.department.toLowerCase() === department.toLowerCase() ||
      asset.location.department.toLowerCase() === department.toLowerCase()
    );
  }
  
  if (building) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.location.building.toLowerCase().includes(building.toLowerCase())
    );
  }
  
  if (manufacturer) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.manufacturer.toLowerCase().includes(manufacturer.toLowerCase())
    );
  }
  
  if (assignee) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.assignedTo.name.toLowerCase().includes(assignee.toLowerCase()) ||
      asset.assignedTo.email.toLowerCase().includes(assignee.toLowerCase())
    );
  }
  
  if (serialNumber) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.serialNumber.toLowerCase().includes(serialNumber.toLowerCase())
    );
  }
  
  if (assetTag) {
    filteredAssets = filteredAssets.filter(asset => 
      asset.assetTag.toLowerCase().includes(assetTag.toLowerCase())
    );
  }
  
  // Global search across multiple fields
  if (search) {
    const searchLower = search.toLowerCase();
    filteredAssets = filteredAssets.filter(asset => 
      asset.assetTag.toLowerCase().includes(searchLower) ||
      asset.serialNumber.toLowerCase().includes(searchLower) ||
      asset.model.toLowerCase().includes(searchLower) ||
      asset.manufacturer.toLowerCase().includes(searchLower) ||
      asset.assignedTo.name.toLowerCase().includes(searchLower) ||
      asset.location.building.toLowerCase().includes(searchLower)
    );
  }
  
  // Pagination
  const startIndex = (parseInt(page) - 1) * parseInt(limit);
  const endIndex = startIndex + parseInt(limit);
  const paginatedAssets = filteredAssets.slice(startIndex, endIndex);
  
  res.json({
    data: paginatedAssets,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: filteredAssets.length,
      totalPages: Math.ceil(filteredAssets.length / parseInt(limit)),
      hasNext: endIndex < filteredAssets.length,
      hasPrev: parseInt(page) > 1
    },
    filters: {
      status: status || null,
      category: category || null,
      department: department || null,
      building: building || null,
      manufacturer: manufacturer || null,
      assignee: assignee || null,
      serialNumber: serialNumber || null,
      assetTag: assetTag || null,
      search: search || null
    },
    summary: {
      totalAssets: mockDeviceHubAssets.length,
      filteredAssets: filteredAssets.length,
      categories: [...new Set(mockDeviceHubAssets.map(a => a.category))],
      manufacturers: [...new Set(mockDeviceHubAssets.map(a => a.manufacturer))],
      statuses: [...new Set(mockDeviceHubAssets.map(a => a.status))],
      buildings: [...new Set(mockDeviceHubAssets.map(a => a.location.building))]
    }
  });
});

// GET /assets/:assetId - Get specific asset by ID
router.get('/assets/:assetId', (req, res) => {
  const asset = mockDeviceHubAssets.find(a => a.assetId === req.params.assetId);
  if (!asset) {
    return res.status(404).json({ 
      error: 'Asset not found',
      assetId: req.params.assetId 
    });
  }
  res.json(asset);
});

// GET /assets/serial/:serialNumber - Get asset by serial number
router.get('/assets/serial/:serialNumber', (req, res) => {
  const asset = mockDeviceHubAssets.find(a => a.serialNumber === req.params.serialNumber);
  if (!asset) {
    return res.status(404).json({ 
      error: 'Asset not found',
      serialNumber: req.params.serialNumber 
    });
  }
  res.json(asset);
});

// GET /assets/tag/:assetTag - Get asset by asset tag
router.get('/assets/tag/:assetTag', (req, res) => {
  const asset = mockDeviceHubAssets.find(a => a.assetTag === req.params.assetTag);
  if (!asset) {
    return res.status(404).json({ 
      error: 'Asset not found',
      assetTag: req.params.assetTag 
    });
  }
  res.json(asset);
});

// POST /assets/:assetId/audit - Perform audit on asset
router.post('/assets/:assetId/audit', (req, res) => {
  const asset = mockDeviceHubAssets.find(a => a.assetId === req.params.assetId);
  if (!asset) {
    return res.status(404).json({ 
      error: 'Asset not found',
      assetId: req.params.assetId 
    });
  }
  
  const auditDate = new Date().toISOString().split('T')[0];
  asset.compliance.lastAuditDate = auditDate;
  asset.compliance.nextAuditDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  asset.lastUpdated = new Date().toISOString();
  
  res.json({
    message: 'Asset audit completed successfully',
    assetId: asset.assetId,
    auditDate: auditDate,
    nextAuditDate: asset.compliance.nextAuditDate,
    complianceStatus: asset.compliance.complianceStatus
  });
});

// PUT /assets/:assetId/assign - Assign asset to user
router.put('/assets/:assetId/assign', (req, res) => {
  const asset = mockDeviceHubAssets.find(a => a.assetId === req.params.assetId);
  if (!asset) {
    return res.status(404).json({ 
      error: 'Asset not found',
      assetId: req.params.assetId 
    });
  }
  
  const { employeeId, name, email, department, title } = req.body;
  
  if (!employeeId || !name || !email) {
    return res.status(400).json({
      error: 'Missing required fields: employeeId, name, email'
    });
  }
  
  const oldAssignee = asset.assignedTo;
  asset.assignedTo = {
    employeeId,
    name,
    email,
    department: department || 'Unknown',
    title: title || 'Staff'
  };
  asset.lastUpdated = new Date().toISOString();
  asset.status = 'Active';
  
  res.json({
    message: 'Asset assignment updated successfully',
    assetId: asset.assetId,
    previousAssignee: oldAssignee,
    newAssignee: asset.assignedTo,
    updatedAt: asset.lastUpdated
  });
});

// GET /reports/summary - Generate summary report
router.get('/reports/summary', (req, res) => {
  const summary = {
    totalAssets: mockDeviceHubAssets.length,
    byCategory: {},
    byStatus: {},
    byManufacturer: {},
    byLocation: {},
    byCondition: {},
    complianceOverview: {
      compliant: 0,
      warning: 0,
      nonCompliant: 0
    },
    financialSummary: {
      totalValue: 0,
      depreciatedValue: 0,
      warrantyExpiring: 0
    },
    maintenanceAlerts: {
      overdue: 0,
      upcoming: 0
    }
  };
  
  mockDeviceHubAssets.forEach(asset => {
    // Category breakdown
    summary.byCategory[asset.category] = (summary.byCategory[asset.category] || 0) + 1;
    
    // Status breakdown
    summary.byStatus[asset.status] = (summary.byStatus[asset.status] || 0) + 1;
    
    // Manufacturer breakdown
    summary.byManufacturer[asset.manufacturer] = (summary.byManufacturer[asset.manufacturer] || 0) + 1;
    
    // Location breakdown
    summary.byLocation[asset.location.building] = (summary.byLocation[asset.location.building] || 0) + 1;
    
    // Condition breakdown
    summary.byCondition[asset.condition] = (summary.byCondition[asset.condition] || 0) + 1;
    
    // Compliance overview
    if (asset.compliance.complianceStatus === 'Compliant') {
      summary.complianceOverview.compliant++;
    } else if (asset.compliance.complianceStatus === 'Warning') {
      summary.complianceOverview.warning++;
    } else {
      summary.complianceOverview.nonCompliant++;
    }
    
    // Financial summary
    if (asset.purchaseInfo.purchasePrice) {
      summary.financialSummary.totalValue += asset.purchaseInfo.purchasePrice;
      if (asset.lifecycle.currentBookValue) {
        summary.financialSummary.depreciatedValue += asset.lifecycle.currentBookValue;
      }
    }
  });
  
  res.json(summary);
});

// GET /analytics/usage - Get usage analytics
router.get('/analytics/usage', (req, res) => {
  const analytics = {
    deviceUtilization: {
      high: mockDeviceHubAssets.filter(a => a.usage && parseFloat(a.usage.averageDailyUsage) > 5).length,
      medium: mockDeviceHubAssets.filter(a => a.usage && parseFloat(a.usage.averageDailyUsage) >= 2 && parseFloat(a.usage.averageDailyUsage) <= 5).length,
      low: mockDeviceHubAssets.filter(a => a.usage && parseFloat(a.usage.averageDailyUsage) < 2).length
    },
    topApplications: [
      { app: 'Google Classroom', devices: Math.floor(mockDeviceHubAssets.length * 0.85) },
      { app: 'Google Docs', devices: Math.floor(mockDeviceHubAssets.length * 0.75) },
      { app: 'Google Slides', devices: Math.floor(mockDeviceHubAssets.length * 0.65) },
      { app: 'Khan Academy', devices: Math.floor(mockDeviceHubAssets.length * 0.45) }
    ],
    productivityTrends: {
      averageScore: Math.floor(mockDeviceHubAssets.reduce((sum, a) => sum + (a.usage ? a.usage.productivityScore : 50), 0) / mockDeviceHubAssets.length),
      improving: Math.floor(mockDeviceHubAssets.length * 0.3),
      stable: Math.floor(mockDeviceHubAssets.length * 0.5),
      declining: Math.floor(mockDeviceHubAssets.length * 0.2)
    }
  };
  
  res.json(analytics);
});

module.exports = router;