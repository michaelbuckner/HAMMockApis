const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../services/database');

const router = express.Router();
const db = getDatabase();

// Helper function to format Intune device response
function formatIntuneDevice(dbRow) {
    if (!dbRow) return null;

    return {
        id: dbRow.id,
        userId: uuidv4(),
        deviceName: dbRow.device_name,
        ownerType: "company",
        managedDeviceOwnerType: "company",
        managementState: dbRow.management_state,
        enrolledDateTime: dbRow.enrolled_date_time,
        lastSyncDateTime: dbRow.last_sync_date_time,
        complianceState: dbRow.compliance_state,
        jailBroken: "Unknown",
        managementAgent: "mdm",
        osVersion: dbRow.os_version,
        easActivated: true,
        easDeviceId: uuidv4(),
        easActivationDateTime: dbRow.enrolled_date_time,
        aadRegistered: true,
        azureADRegistered: true,
        deviceEnrollmentType: "windowsAzureADJoin",
        lostModeState: "disabled",
        activationLockBypassCode: null,
        emailAddress: dbRow.user_principal_name,
        azureActiveDirectoryDeviceId: uuidv4(),
        azureADDeviceId: uuidv4(),
        deviceRegistrationState: "registered",
        deviceCategoryDisplayName: dbRow.device_category,
        isSupervised: false,
        exchangeLastSuccessfulSyncDateTime: dbRow.last_sync_date_time,
        exchangeAccessState: "allowed",
        exchangeAccessStateReason: "none",
        remoteAssistanceSessionUrl: null,
        remoteAssistanceSessionErrorDetails: null,
        isEncrypted: true,
        userPrincipalName: dbRow.user_principal_name,
        model: dbRow.model,
        manufacturer: dbRow.manufacturer,
        imei: null,
        complianceGracePeriodExpirationDateTime: "2025-10-09T18:44:38.127Z",
        serialNumber: dbRow.serial_number,
        phoneNumber: null,
        androidSecurityPatchLevel: null,
        userDisplayName: `NYC DOE User`,
        configurationManagerClientEnabledFeatures: null,
        wiFiMacAddress: dbRow.wifi_mac_address,
        deviceHealthAttestationState: null,
        subscriberCarrier: null,
        meid: null,
        totalStorageSpaceInBytes: dbRow.total_storage_bytes,
        freeStorageSpaceInBytes: Math.floor(dbRow.total_storage_bytes * (0.3 + Math.random() * 0.4)), // Random free space 30-70%
        managedDeviceName: dbRow.device_name,
        partnerReportedThreatState: "activated",
        retireAfterDateTime: "2028-09-08T18:44:38.127Z",
        usersLoggedOn: [],
        preferMdmOverGroupPolicyAppliedDateTime: dbRow.enrolled_date_time,
        autopilotEnrolled: true,
        requireUserEnrollmentApproval: false,
        managementCertificateExpirationDate: "2026-09-09T18:44:38.127Z",
        iccid: null,
        udid: null,
        roleScopeTagIds: ["0"],
        windowsActiveMalwareCount: 0,
        windowsRemediatedMalwareCount: 0,
        notes: dbRow.notes,
        configurationManagerClientHealthState: null,
        configurationManagerClientInformation: null,
        ethernetMacAddress: dbRow.wifi_mac_address?.replace(/:/g, '').toUpperCase(),
        physicalMemoryInBytes: dbRow.physical_memory_bytes,
        processorArchitecture: "x64",
        specificationVersion: null,
        joinType: "azureADJoined",
        skuFamily: null,
        skuNumber: null,
        managementFeatures: "none",
        chromeOSDeviceInfo: [{
            annotatedAssetId: dbRow.serial_number?.replace('NYC-SN', 'NYC-AT'),
            annotatedLocation: "NYC Department of Education",
            annotatedUser: dbRow.user_principal_name,
            lastSyncDateTime: dbRow.last_sync_date_time,
            supportEndDateTime: "2029-09-03T00:00:00.000Z"
        }],
        operatingSystem: dbRow.operating_system,
        deviceType: "chromeOS"
    };
}

// Root endpoint - device management info
router.get('/', (req, res) => {
    res.json({
        message: 'Microsoft Intune Device Management API (Mock)',
        version: '1.0',
        endpoints: {
            devices: '/deviceManagement/managedDevices',
            deviceById: '/deviceManagement/managedDevices/{id}',
            filterDevices: '/deviceManagement/managedDevices?$filter=serialNumber'
        },
        dataSource: 'SQLite Database (NYC DOE CSV Import)',
        totalDevices: db.getHealthStats().records.intune
    });
});

// GET /deviceManagement/managedDevices - Get all managed devices with optional filtering
router.get('/deviceManagement/managedDevices', (req, res) => {
    try {
        const filter = req.query['$filter'];
        const top = parseInt(req.query['$top']) || 100;
        const skip = parseInt(req.query['$skip']) || 0;

        let devices = [];

        if (filter) {
            // Handle filter parameter - look for serial number
            const device = db.getIntuneDeviceBySerial(filter);
            if (device) {
                devices = [device];
            }
        } else {
            // Get paginated results
            devices = db.getIntuneDevices(top, skip);
        }

        const response = {
            "@odata.context": "https://graph.microsoft.com/v1.0/$metadata#deviceManagement/managedDevices",
            "@odata.count": devices.length,
            value: devices.map(device => formatIntuneDevice(device))
        };

        console.log(`📱 Intune API: Returning ${devices.length} devices (filter: ${filter || 'none'}, top: ${top}, skip: ${skip})`);
        res.json(response);

    } catch (error) {
        console.error('❌ Error in Intune devices endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /deviceManagement/managedDevices/{id} - Get specific device by ID
router.get('/deviceManagement/managedDevices/:id', (req, res) => {
    try {
        const deviceId = req.params.id;
        
        // Try to find device by ID or serial number
        let device = db.getIntuneDeviceBySerial(deviceId);
        
        if (!device) {
            // Try searching by device ID
            const stmt = db.db.prepare('SELECT * FROM intune_devices WHERE id = ?');
            device = stmt.get(deviceId);
        }

        if (!device) {
            return res.status(404).json({
                error: 'Device not found',
                message: `No device found with ID: ${deviceId}`,
                timestamp: new Date().toISOString()
            });
        }

        const formattedDevice = formatIntuneDevice(device);
        console.log(`📱 Intune API: Returning device ${deviceId}`);
        res.json(formattedDevice);

    } catch (error) {
        console.error('❌ Error in Intune device by ID endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /deviceManagement/managedDevices/search - Search devices
router.get('/deviceManagement/managedDevices/search', (req, res) => {
    try {
        const { q, serialNumber, deviceName } = req.query;
        const top = parseInt(req.query['$top']) || 50;
        const skip = parseInt(req.query['$skip']) || 0;

        let devices = [];

        if (serialNumber) {
            const device = db.getIntuneDeviceBySerial(serialNumber);
            if (device) devices = [device];
        } else if (q || deviceName) {
            // Simple search by device name
            const searchTerm = q || deviceName;
            const stmt = db.db.prepare(`
                SELECT * FROM intune_devices 
                WHERE device_name LIKE ? 
                   OR serial_number LIKE ?
                   OR manufacturer LIKE ?
                ORDER BY serial_number
                LIMIT ? OFFSET ?
            `);
            const searchPattern = `%${searchTerm}%`;
            devices = stmt.all(searchPattern, searchPattern, searchPattern, top, skip);
        } else {
            devices = db.getIntuneDevices(top, skip);
        }

        const response = {
            "@odata.context": "https://graph.microsoft.com/v1.0/$metadata#deviceManagement/managedDevices",
            "@odata.count": devices.length,
            value: devices.map(device => formatIntuneDevice(device)),
            searchQuery: { q, serialNumber, deviceName },
            pagination: { top, skip }
        };

        console.log(`🔍 Intune Search: Found ${devices.length} devices (query: ${q || serialNumber || deviceName || 'all'})`);
        res.json(response);

    } catch (error) {
        console.error('❌ Error in Intune search endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Health check endpoint
router.get('/health', (req, res) => {
    try {
        const health = db.getHealthStats();
        res.json({
            ...health,
            endpoint: 'Intune Device Management API',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;