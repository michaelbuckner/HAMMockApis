/**
 * DOE Asset Sync Business Rule
 * 
 * Business Rule Configuration:
 * - Name: DOE Asset Sync
 * - Table: Hardware [alm_hardware] or Asset [alm_asset]
 * - When: Before/After Insert/Update (as needed)
 * - Advanced: true
 */

(function executeRule(current, previous /*null when async*/) {
    
    try {
        // Initialize the integration class
        var integration = new DOE_HardwareAssetIntegration();
        
        // Test connectivity first
        gs.info('Testing API connectivity...');
        var connectivityTest = integration.testConnectivity();
        
        if (!connectivityTest.intuneAPI || !connectivityTest.deviceHubAPI) {
            gs.error('DOE Asset Sync: API connectivity issues - ' + JSON.stringify(connectivityTest.errors));
            return;
        }
        
        gs.info('API connectivity confirmed - proceeding with sync');
        
        // Configure sync options
        var syncOptions = {
            // Filter for specific device types (optional)
            deviceFilter: 'operatingSystem eq \'ChromeOS\'', // Only sync Chromebooks
            
            // Limit number of devices for testing
            maxDevices: 50,
            
            // Filter DeviceHub assets
            assetCategory: 'chromebook',
            assetStatus: 'active',
            
            // Select specific fields from Intune (optional)
            selectFields: 'deviceName,serialNumber,manufacturer,model,operatingSystem,complianceState,managementState,lastSyncDateTime'
        };
        
        // Execute the sync process
        gs.info('Starting DOE hardware asset sync...');
        var syncResults = integration.syncHardwareAssets(syncOptions);
        
        if (syncResults.success) {
            gs.info('DOE Asset Sync completed successfully:');
            gs.info('  - Duration: ' + syncResults.duration);
            gs.info('  - Intune devices: ' + syncResults.sources.intune.devicesFound);
            gs.info('  - DeviceHub assets: ' + syncResults.sources.deviceHub.assetsFound);
            gs.info('  - Correlation rate: ' + syncResults.correlation.matchRate);
            gs.info('  - IRE processed: ' + syncResults.ire.processed);
            gs.info('  - CIs created: ' + syncResults.ire.created);
            gs.info('  - CIs updated: ' + syncResults.ire.updated);
            gs.info('  - Errors: ' + syncResults.ire.errors);
            
            // Log recommendations if any
            if (syncResults.recommendations && syncResults.recommendations.length > 0) {
                gs.info('Recommendations:');
                for (var i = 0; i < syncResults.recommendations.length; i++) {
                    gs.info('  - ' + syncResults.recommendations[i]);
                }
            }
            
        } else {
            gs.error('DOE Asset Sync failed: ' + syncResults.error);
        }
        
    } catch (e) {
        gs.error('DOE Asset Sync Business Rule error: ' + e.message);
    }

})(current, previous);