/**
 * DOE Hardware Asset Sync - Scheduled Job Script
 * 
 * Scheduled Job Configuration:
 * - Name: DOE Hardware Asset Sync
 * - Run: Daily (or as needed)
 * - Time: Off-peak hours (e.g., 2:00 AM)
 * - Active: true
 * 
 * This script can be used in a Scheduled Job (sysauto_script) to automatically
 * sync hardware assets from DOE's Mock APIs on a regular schedule.
 */

try {
    gs.info('=== DOE Hardware Asset Sync - Scheduled Job Starting ===');
    var startTime = new Date();
    
    // Initialize the integration class
    var integration = new DOE_HardwareAssetIntegration();
    
    // Test connectivity first
    gs.info('Testing API connectivity...');
    var connectivityTest = integration.testConnectivity();
    
    if (!connectivityTest.intuneAPI) {
        throw new Error('Intune API connectivity failed: ' + JSON.stringify(connectivityTest.errors));
    }
    
    if (!connectivityTest.deviceHubAPI) {
        throw new Error('DeviceHub API connectivity failed: ' + JSON.stringify(connectivityTest.errors));
    }
    
    gs.info('API connectivity confirmed - both APIs are accessible');
    
    // Configure sync options for scheduled run
    var syncOptions = {
        // Sync all active Chromebooks
        deviceFilter: 'operatingSystem eq \'ChromeOS\' and managementState eq \'managed\'',
        
        // Reasonable batch size for scheduled runs
        maxDevices: 200,
        maxAssets: 200,
        
        // Filter for active assets only
        assetCategory: 'chromebook',
        assetStatus: 'active',
        
        // Select essential fields to optimize API calls
        selectFields: 'deviceName,serialNumber,manufacturer,model,operatingSystem,osVersion,complianceState,managementState,enrolledDateTime,lastSyncDateTime,physicalMemoryInBytes,totalStorageSpaceInBytes,wiFiMacAddress'
    };
    
    // Execute the sync process
    gs.info('Starting hardware asset synchronization...');
    var syncResults = integration.syncHardwareAssets(syncOptions);
    
    if (syncResults.success) {
        // Log success metrics
        gs.info('=== DOE Hardware Asset Sync - Completed Successfully ===');
        gs.info('Execution Time: ' + syncResults.duration);
        gs.info('');
        gs.info('Data Sources:');
        gs.info('  Intune API: ' + syncResults.sources.intune.devicesFound + ' devices found');
        gs.info('  DeviceHub API: ' + syncResults.sources.deviceHub.assetsFound + ' assets found');
        gs.info('');
        gs.info('Data Correlation:');
        gs.info('  Total Devices: ' + syncResults.correlation.totalDevices);
        gs.info('  Matched Devices: ' + syncResults.correlation.matchedDevices);
        gs.info('  Unmatched Devices: ' + syncResults.correlation.unmatchedDevices);
        gs.info('  Match Rate: ' + syncResults.correlation.matchRate);
        gs.info('');
        gs.info('IRE Processing Results:');
        gs.info('  Total Processed: ' + syncResults.ire.processed);
        gs.info('  CIs Created: ' + syncResults.ire.created);
        gs.info('  CIs Updated: ' + syncResults.ire.updated);
        gs.info('  Processing Errors: ' + syncResults.ire.errors);
        
        // Log recommendations
        if (syncResults.recommendations && syncResults.recommendations.length > 0) {
            gs.info('');
            gs.info('System Recommendations:');
            for (var i = 0; i < syncResults.recommendations.length; i++) {
                gs.info('  - ' + syncResults.recommendations[i]);
            }
        }
        
        // Create success event for monitoring
        var event = new GlideRecord('sysevent');
        event.initialize();
        event.name = 'doe.asset.sync.success';
        event.source = 'DOE_HardwareAssetIntegration';
        event.description = 'Hardware asset sync completed successfully';
        event.parm1 = syncResults.ire.processed.toString();
        event.parm2 = syncResults.ire.created.toString();
        event.parm3 = syncResults.ire.updated.toString();
        event.insert();
        
        // Update system property with last successful sync time
        gs.setProperty('doe.last.successful.sync', new GlideDateTime().toString());
        
    } else {
        // Log failure and create error event
        gs.error('=== DOE Hardware Asset Sync - Failed ===');
        gs.error('Error: ' + syncResults.error);
        gs.error('Duration: ' + syncResults.duration);
        
        // Create error event for monitoring/alerting
        var errorEvent = new GlideRecord('sysevent');
        errorEvent.initialize();
        errorEvent.name = 'doe.asset.sync.error';
        errorEvent.source = 'DOE_HardwareAssetIntegration';
        errorEvent.description = 'Hardware asset sync failed: ' + syncResults.error;
        errorEvent.parm1 = syncResults.error;
        errorEvent.insert();
        
        // Could also create an incident or send notification here
        // Example: Send email to IT admin team
        var notification = new GlideEmailOutbound();
        notification.setSubject('DOE Hardware Asset Sync Failed');
        notification.setBody('The scheduled hardware asset sync job failed with error: ' + syncResults.error + '\n\nPlease check the system logs and API connectivity.');
        notification.addAddress('it-admin@nycdoe.edu'); // Replace with actual email
        notification.send();
    }
    
} catch (e) {
    gs.error('=== DOE Hardware Asset Sync - Exception ===');
    gs.error('Exception: ' + e.message);
    gs.error('Stack: ' + e.stack);
    
    // Create error event
    var exceptionEvent = new GlideRecord('sysevent');
    exceptionEvent.initialize();
    exceptionEvent.name = 'doe.asset.sync.exception';
    exceptionEvent.source = 'DOE_HardwareAssetIntegration';
    exceptionEvent.description = 'Hardware asset sync encountered an exception: ' + e.message;
    exceptionEvent.parm1 = e.message;
    exceptionEvent.insert();
    
} finally {
    var endTime = new Date();
    var totalDuration = endTime.getTime() - startTime.getTime();
    gs.info('=== DOE Hardware Asset Sync - Scheduled Job Completed ===');
    gs.info('Total Job Duration: ' + totalDuration + ' ms');
}