const express = require('express');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const router = express.Router();

// Load ASN CSV data for realistic device information
let asnDevices = [];
let mockDevices = [];

// Load CSV data on startup
const csvPath = path.join(__dirname, '../../NYC_Chromebook_ASN_Import_350K.csv');
if (fs.existsSync(csvPath)) {
  fs.createReadStream(csvPath)
    .pipe(csv())
    .on('data', (row) => {
      asnDevices.push({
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
        carrier: row['Carrier']
      });
    })
    .on('end', () => {
      console.log(`Loaded ${asnDevices.length} devices from ASN CSV`);
      // Generate mock devices AFTER CSV is loaded
      mockDevices = generateMockDevices();
      console.log(`Generated ${mockDevices.length} mock devices`);
    });
} else {
  // Generate mock devices without ASN data if CSV doesn't exist
  mockDevices = generateMockDevices();
}

// Enhanced mock devices based on Microsoft Graph API structure + ASN data
const generateMockDevices = () => {
  const devices = [];
  const operatingSystems = ['Windows 11 Pro', 'Windows 10 Pro', 'macOS Big Sur', 'iOS 15.0', 'Android 11'];
  const deviceTypes = ['windowsRT', 'desktop', 'iPhone', 'android', 'macMDM'];
  const complianceStates = ['compliant', 'noncompliant', 'conflict', 'error', 'inGracePeriod', 'configManager'];
  const managementStates = ['managed', 'retirePending', 'retireFailed', 'wipePending', 'wipeFailed', 'unhealthy'];
  
  // Generate devices from ASN data
  for (let i = 0; i < Math.min(asnDevices.length, 2000); i++) {
    const asnDevice = asnDevices[i];
    const deviceId = uuidv4();
    const enrolledDate = new Date(asnDevice.orderDate || '2024-01-15');
    const lastSyncDate = new Date();
    lastSyncDate.setHours(lastSyncDate.getHours() - Math.floor(Math.random() * 24));
    
    const device = {
      id: deviceId,
      userId: uuidv4(),
      deviceName: `NYC-${asnDevice.assetTag || `DEVICE-${i + 1}`}`,
      ownerType: 'company',
      managedDeviceOwnerType: 'company',
      managementState: managementStates[Math.floor(Math.random() * managementStates.length)],
      enrolledDateTime: enrolledDate.toISOString(),
      lastSyncDateTime: lastSyncDate.toISOString(),
      complianceState: complianceStates[Math.floor(Math.random() * complianceStates.length)],
      jailBroken: 'Unknown',
      managementAgent: 'mdm',
      osVersion: '11.0.22000.1455',
      easActivated: true,
      easDeviceId: uuidv4(),
      easActivationDateTime: enrolledDate.toISOString(),
      aadRegistered: true,
      azureADRegistered: true,
      deviceEnrollmentType: 'windowsAzureADJoin',
      lostModeState: 'disabled',
      activationLockBypassCode: null,
      emailAddress: `user${i + 1}@nycdoe.edu`,
      azureActiveDirectoryDeviceId: uuidv4(),
      azureADDeviceId: uuidv4(),
      deviceRegistrationState: 'registered',
      deviceCategoryDisplayName: 'Chromebook',
      isSupervised: false,
      exchangeLastSuccessfulSyncDateTime: lastSyncDate.toISOString(),
      exchangeAccessState: 'allowed',
      exchangeAccessStateReason: 'none',
      remoteAssistanceSessionUrl: null,
      remoteAssistanceSessionErrorDetails: null,
      isEncrypted: true,
      userPrincipalName: `user${i + 1}@nycdoe.edu`,
      model: asnDevice.modelId || 'Chromebook',
      manufacturer: asnDevice.manufacturer || 'Google',
      imei: null,
      complianceGracePeriodExpirationDateTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      serialNumber: asnDevice.serialNumber,
      phoneNumber: null,
      androidSecurityPatchLevel: null,
      userDisplayName: `NYC DOE User ${i + 1}`,
      configurationManagerClientEnabledFeatures: null,
      wiFiMacAddress: generateMacAddress(),
      deviceHealthAttestationState: null,
      subscriberCarrier: null,
      meid: null,
      totalStorageSpaceInBytes: 64000000000, // 64GB typical for Chromebooks
      freeStorageSpaceInBytes: Math.floor(Math.random() * 32000000000) + 16000000000,
      managedDeviceName: `NYC-${asnDevice.assetTag || `DEVICE-${i + 1}`}`,
      partnerReportedThreatState: 'activated',
      retireAfterDateTime: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000).toISOString(),
      usersLoggedOn: [],
      preferMdmOverGroupPolicyAppliedDateTime: enrolledDate.toISOString(),
      autopilotEnrolled: true,
      requireUserEnrollmentApproval: false,
      managementCertificateExpirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      iccid: null,
      udid: null,
      roleScopeTagIds: ['0'],
      windowsActiveMalwareCount: 0,
      windowsRemediatedMalwareCount: 0,
      notes: `Chromebook from PO: ${asnDevice.poNumber}`,
      configurationManagerClientHealthState: null,
      configurationManagerClientInformation: null,
      ethernetMacAddress: generateMacAddress(),
      physicalMemoryInBytes: 4294967296, // 4GB typical for Chromebooks
      processorArchitecture: 'x64',
      specificationVersion: null,
      joinType: 'azureADJoined',
      skuFamily: null,
      skuNumber: null,
      managementFeatures: 'none',
      chromeOSDeviceInfo: [
        {
          annotatedAssetId: asnDevice.assetTag,
          annotatedLocation: 'NYC Department of Education',
          annotatedUser: `user${i + 1}@nycdoe.edu`,
          lastSyncDateTime: lastSyncDate.toISOString(),
          supportEndDateTime: asnDevice.svcContractEndDate ? new Date(asnDevice.svcContractEndDate).toISOString() : null
        }
      ],
      operatingSystem: 'ChromeOS',
      deviceType: 'chromeOS'
    };
    
    devices.push(device);
  }
  
  // Add some additional variety with other device types
  for (let i = 0; i < 20; i++) {
    const deviceId = uuidv4();
    const enrolledDate = new Date(2024, Math.floor(Math.random() * 9), Math.floor(Math.random() * 28) + 1);
    const lastSyncDate = new Date();
    lastSyncDate.setHours(lastSyncDate.getHours() - Math.floor(Math.random() * 24));
    
    const osType = operatingSystems[Math.floor(Math.random() * operatingSystems.length)];
    const deviceType = deviceTypes[Math.floor(Math.random() * deviceTypes.length)];
    
    devices.push({
      id: deviceId,
      userId: uuidv4(),
      deviceName: `NYC-MIXED-${String(i + 1).padStart(3, '0')}`,
      ownerType: 'company',
      managedDeviceOwnerType: 'company',
      managementState: managementStates[Math.floor(Math.random() * managementStates.length)],
      enrolledDateTime: enrolledDate.toISOString(),
      lastSyncDateTime: lastSyncDate.toISOString(),
      complianceState: complianceStates[Math.floor(Math.random() * complianceStates.length)],
      jailBroken: deviceType === 'iPhone' ? (Math.random() > 0.9 ? 'True' : 'False') : 'Unknown',
      managementAgent: 'mdm',
      osVersion: getOSVersion(osType),
      easActivated: true,
      easDeviceId: uuidv4(),
      easActivationDateTime: enrolledDate.toISOString(),
      aadRegistered: true,
      azureADRegistered: true,
      deviceEnrollmentType: getEnrollmentType(deviceType),
      lostModeState: 'disabled',
      activationLockBypassCode: null,
      emailAddress: `teacher${i + 1}@nycdoe.edu`,
      azureActiveDirectoryDeviceId: uuidv4(),
      azureADDeviceId: uuidv4(),
      deviceRegistrationState: 'registered',
      deviceCategoryDisplayName: getCategoryDisplayName(deviceType),
      isSupervised: deviceType === 'iPhone' || deviceType === 'android',
      exchangeLastSuccessfulSyncDateTime: lastSyncDate.toISOString(),
      exchangeAccessState: 'allowed',
      exchangeAccessStateReason: 'none',
      remoteAssistanceSessionUrl: null,
      remoteAssistanceSessionErrorDetails: null,
      isEncrypted: true,
      userPrincipalName: `teacher${i + 1}@nycdoe.edu`,
      model: getDeviceModel(deviceType),
      manufacturer: getManufacturer(deviceType),
      imei: deviceType === 'iPhone' || deviceType === 'android' ? generateIMEI() : null,
      complianceGracePeriodExpirationDateTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      serialNumber: `SN-${deviceType.toUpperCase()}-${String(i + 1).padStart(6, '0')}`,
      phoneNumber: deviceType === 'iPhone' || deviceType === 'android' ? generatePhoneNumber() : null,
      androidSecurityPatchLevel: deviceType === 'android' ? '2024-09-01' : null,
      userDisplayName: `NYC DOE Teacher ${i + 1}`,
      configurationManagerClientEnabledFeatures: null,
      wiFiMacAddress: generateMacAddress(),
      deviceHealthAttestationState: null,
      subscriberCarrier: deviceType === 'iPhone' || deviceType === 'android' ? 'Verizon' : null,
      meid: deviceType === 'iPhone' || deviceType === 'android' ? generateMEID() : null,
      totalStorageSpaceInBytes: getStorageSize(deviceType),
      freeStorageSpaceInBytes: Math.floor(getStorageSize(deviceType) * (Math.random() * 0.5 + 0.2)),
      managedDeviceName: `NYC-MIXED-${String(i + 1).padStart(3, '0')}`,
      partnerReportedThreatState: 'activated',
      retireAfterDateTime: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000).toISOString(),
      usersLoggedOn: [],
      preferMdmOverGroupPolicyAppliedDateTime: enrolledDate.toISOString(),
      autopilotEnrolled: deviceType === 'windowsRT' || deviceType === 'desktop',
      requireUserEnrollmentApproval: false,
      managementCertificateExpirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      iccid: deviceType === 'iPhone' || deviceType === 'android' ? generateICCID() : null,
      udid: deviceType === 'iPhone' ? generateUDID() : null,
      roleScopeTagIds: ['0'],
      windowsActiveMalwareCount: deviceType === 'windowsRT' || deviceType === 'desktop' ? Math.floor(Math.random() * 3) : 0,
      windowsRemediatedMalwareCount: deviceType === 'windowsRT' || deviceType === 'desktop' ? Math.floor(Math.random() * 5) : 0,
      notes: `${getCategoryDisplayName(deviceType)} managed by NYC DOE`,
      configurationManagerClientHealthState: null,
      configurationManagerClientInformation: null,
      ethernetMacAddress: deviceType === 'desktop' ? generateMacAddress() : null,
      physicalMemoryInBytes: getMemorySize(deviceType),
      processorArchitecture: getProcessorArch(deviceType),
      specificationVersion: null,
      joinType: 'azureADJoined',
      skuFamily: null,
      skuNumber: null,
      managementFeatures: 'none',
      operatingSystem: osType,
      deviceType: deviceType
    });
  }
  
  return devices;
};

// Helper functions for device generation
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

function generateIMEI() {
  return Array.from({length: 15}, () => Math.floor(Math.random() * 10)).join('');
}

function generatePhoneNumber() {
  return `+1-555-${String(Math.floor(Math.random() * 900) + 100)}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

function generateMEID() {
  return Array.from({length: 14}, () => Math.floor(Math.random() * 16).toString(16).toUpperCase()).join('');
}

function generateICCID() {
  return Array.from({length: 19}, () => Math.floor(Math.random() * 10)).join('');
}

function generateUDID() {
  return Array.from({length: 40}, () => Math.floor(Math.random() * 16).toString(16).toLowerCase()).join('');
}

function getOSVersion(osType) {
  const versions = {
    'Windows 11 Pro': '10.0.22000.1455',
    'Windows 10 Pro': '10.0.19041.1234',
    'macOS Big Sur': '11.6.8',
    'iOS 15.0': '15.7.9',
    'Android 11': '11.0.0'
  };
  return versions[osType] || '1.0.0';
}

function getEnrollmentType(deviceType) {
  const types = {
    windowsRT: 'windowsAzureADJoin',
    desktop: 'windowsAzureADJoin',
    iPhone: 'appleBulkWithUser',
    android: 'androidEnterpriseDedicatedDevice',
    macMDM: 'appleUserEnrollment'
  };
  return types[deviceType] || 'unknown';
}

function getCategoryDisplayName(deviceType) {
  const categories = {
    windowsRT: 'Windows Laptop',
    desktop: 'Windows Desktop',
    iPhone: 'iPhone',
    android: 'Android Tablet',
    macMDM: 'MacBook'
  };
  return categories[deviceType] || 'Unknown Device';
}

function getDeviceModel(deviceType) {
  const models = {
    windowsRT: 'Surface Pro 8',
    desktop: 'OptiPlex 7090',
    iPhone: 'iPhone 13',
    android: 'Galaxy Tab A8',
    macMDM: 'MacBook Air'
  };
  return models[deviceType] || 'Unknown Model';
}

function getManufacturer(deviceType) {
  const manufacturers = {
    windowsRT: 'Microsoft',
    desktop: 'Dell',
    iPhone: 'Apple',
    android: 'Samsung',
    macMDM: 'Apple'
  };
  return manufacturers[deviceType] || 'Unknown';
}

function getStorageSize(deviceType) {
  const sizes = {
    windowsRT: 512 * 1024 * 1024 * 1024, // 512GB
    desktop: 1024 * 1024 * 1024 * 1024, // 1TB
    iPhone: 128 * 1024 * 1024 * 1024, // 128GB
    android: 64 * 1024 * 1024 * 1024, // 64GB
    macMDM: 512 * 1024 * 1024 * 1024 // 512GB
  };
  return sizes[deviceType] || 64 * 1024 * 1024 * 1024;
}

function getMemorySize(deviceType) {
  const sizes = {
    windowsRT: 16 * 1024 * 1024 * 1024, // 16GB
    desktop: 32 * 1024 * 1024 * 1024, // 32GB
    iPhone: 6 * 1024 * 1024 * 1024, // 6GB
    android: 4 * 1024 * 1024 * 1024, // 4GB
    macMDM: 16 * 1024 * 1024 * 1024 // 16GB
  };
  return sizes[deviceType] || 4 * 1024 * 1024 * 1024;
}

function getProcessorArch(deviceType) {
  const archs = {
    windowsRT: 'x64',
    desktop: 'x64',
    iPhone: 'arm64',
    android: 'arm64',
    macMDM: 'arm64'
  };
  return archs[deviceType] || 'x64';
}

// Mock devices are now generated asynchronously after CSV load

// Microsoft Graph API compatible routes

// GET /deviceManagement/managedDevices - List managed devices
router.get('/deviceManagement/managedDevices', (req, res) => {
  const { $skip = 0, $top = 100, $filter, $select, $orderby, $count } = req.query;
  const skipNum = parseInt($skip);
  const topNum = Math.min(parseInt($top), 1000); // Max 1000 per request
  
  let filteredDevices = [...mockDevices];
  
  // Apply filter if provided
  if ($filter) {
    const filterLower = $filter.toLowerCase();
    filteredDevices = filteredDevices.filter(device => {
      return Object.values(device).some(value => 
        value && value.toString().toLowerCase().includes(filterLower)
      );
    });
  }
  
  // Apply ordering if provided
  if ($orderby) {
    const [field, direction] = $orderby.split(' ');
    const asc = !direction || direction.toLowerCase() === 'asc';
    filteredDevices.sort((a, b) => {
      const aVal = a[field] || '';
      const bVal = b[field] || '';
      return asc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    });
  }
  
  const totalCount = filteredDevices.length;
  const paginatedDevices = filteredDevices.slice(skipNum, skipNum + topNum);
  
  // Apply select if provided
  if ($select) {
    const fields = $select.split(',').map(f => f.trim());
    const selectedDevices = paginatedDevices.map(device => {
      const selected = {};
      fields.forEach(field => {
        if (device.hasOwnProperty(field)) {
          selected[field] = device[field];
        }
      });
      return selected;
    });
    paginatedDevices.splice(0, paginatedDevices.length, ...selectedDevices);
  }
  
  const response = {
    '@odata.context': 'https://graph.microsoft.com/v1.0/$metadata#deviceManagement/managedDevices',
    value: paginatedDevices
  };
  
  // Add count if requested
  if ($count === 'true') {
    response['@odata.count'] = totalCount;
  }
  
  // Add next link if there are more results
  if (skipNum + topNum < totalCount) {
    const nextSkip = skipNum + topNum;
    response['@odata.nextLink'] = `https://graph.microsoft.com/v1.0/deviceManagement/managedDevices?$skip=${nextSkip}&$top=${topNum}`;
  }
  
  res.json(response);
});

// GET /deviceManagement/managedDevices/{id} - Get specific managed device
router.get('/deviceManagement/managedDevices/:id', (req, res) => {
  const device = mockDevices.find(d => d.id === req.params.id);
  if (!device) {
    return res.status(404).json({
      error: {
        code: 'NotFound',
        message: `Device with id '${req.params.id}' was not found.`
      }
    });
  }
  
  res.json({
    '@odata.context': `https://graph.microsoft.com/v1.0/$metadata#deviceManagement/managedDevices/$entity`,
    ...device
  });
});

// POST /deviceManagement/managedDevices/{id}/retire - Retire device
router.post('/deviceManagement/managedDevices/:id/retire', (req, res) => {
  const device = mockDevices.find(d => d.id === req.params.id);
  if (!device) {
    return res.status(404).json({
      error: {
        code: 'NotFound',
        message: `Device with id '${req.params.id}' was not found.`
      }
    });
  }
  
  device.managementState = 'retirePending';
  device.retireAfterDateTime = new Date().toISOString();
  
  res.status(204).send();
});

// POST /deviceManagement/managedDevices/{id}/wipe - Wipe device
router.post('/deviceManagement/managedDevices/:id/wipe', (req, res) => {
  const device = mockDevices.find(d => d.id === req.params.id);
  if (!device) {
    return res.status(404).json({
      error: {
        code: 'NotFound',
        message: `Device with id '${req.params.id}' was not found.`
      }
    });
  }
  
  device.managementState = 'wipePending';
  
  res.status(204).send();
});

// POST /deviceManagement/managedDevices/{id}/syncDevice - Sync device
router.post('/deviceManagement/managedDevices/:id/syncDevice', (req, res) => {
  const device = mockDevices.find(d => d.id === req.params.id);
  if (!device) {
    return res.status(404).json({
      error: {
        code: 'NotFound',
        message: `Device with id '${req.params.id}' was not found.`
      }
    });
  }
  
  device.lastSyncDateTime = new Date().toISOString();
  
  res.status(204).send();
});

// GET /deviceManagement/managedDevices/{id}/windowsProtectionState
router.get('/deviceManagement/managedDevices/:id/windowsProtectionState', (req, res) => {
  const device = mockDevices.find(d => d.id === req.params.id);
  if (!device) {
    return res.status(404).json({
      error: {
        code: 'NotFound',
        message: `Device with id '${req.params.id}' was not found.`
      }
    });
  }
  
  if (device.operatingSystem !== 'Windows 11 Pro' && device.operatingSystem !== 'Windows 10 Pro') {
    return res.status(400).json({
      error: {
        code: 'BadRequest',
        message: 'Windows protection state is only available for Windows devices.'
      }
    });
  }
  
  res.json({
    '@odata.context': 'https://graph.microsoft.com/v1.0/$metadata#deviceManagement/managedDevices(\'' + req.params.id + '\')/windowsProtectionState/$entity',
    id: uuidv4(),
    lastReportedDateTime: device.lastSyncDateTime,
    malwareProtectionEnabled: true,
    realTimeProtectionEnabled: true,
    networkInspectionSystemEnabled: true,
    quickScanOverdue: false,
    fullScanOverdue: false,
    signatureUpdateOverdue: false,
    rebootRequired: false,
    fullScanRequired: false,
    engineVersion: '1.1.19300.2',
    signatureVersion: '1.375.1471.0',
    antiMalwareVersion: '4.18.2202.4',
    lastQuickScanDateTime: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
    lastFullScanDateTime: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
    lastQuickScanSignatureVersion: '1.375.1471.0',
    lastFullScanSignatureVersion: '1.375.1471.0'
  });
});

// GET /deviceManagement/reports/exportJobs - Export jobs (reports)
router.get('/deviceManagement/reports/exportJobs', (req, res) => {
  res.json({
    '@odata.context': 'https://graph.microsoft.com/v1.0/$metadata#deviceManagement/reports/exportJobs',
    value: [
      {
        id: uuidv4(),
        reportName: 'DeviceComplianceOrg',
        status: 'completed',
        requestDateTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        expirationDateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        url: `https://mock-api-server/reports/export/${uuidv4()}.csv`
      }
    ]
  });
});

// Legacy routes for backward compatibility
router.get('/devices', (req, res) => {
  // Redirect to new Graph API endpoint
  req.url = '/deviceManagement/managedDevices';
  return router.handle(req, res);
});

router.get('/devices/:id', (req, res) => {
  // Redirect to new Graph API endpoint
  req.url = `/deviceManagement/managedDevices/${req.params.id}`;
  return router.handle(req, res);
});

module.exports = router;