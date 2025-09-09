/**
 * DOE Test Asset Sync - UI Action
 * 
 * UI Action Configuration:
 * - Name: Test DOE Asset Sync
 * - Table: Any appropriate table (e.g., Hardware, Asset)
 * - Action name: test_doe_sync
 * - Form button: true
 * - List button: true
 * - Client: false (server-side)
 * - Condition: gs.hasRole('admin') || gs.hasRole('asset')
 */

// Server-side script for UI Action
try {
    gs.addInfoMessage('Starting DOE Hardware Asset Sync test...');
    
    // Initialize the integration
    var integration = new DOE_HardwareAssetIntegration();
    
    // Test with limited scope for UI testing
    var testOptions = {
        // Limit to small batch for testing
        maxDevices: 10,
        maxAssets: 10,
        
        // Filter for Chromebooks only (simplified filter format)
        deviceFilter: 'ChromeOS',
        assetCategory: 'chromebook',
        
        // Select minimal fields for faster testing
        selectFields: 'deviceName,serialNumber,manufacturer,model,operatingSystem,complianceState'
    };
    
    // Execute test sync
    var results = integration.syncHardwareAssets(testOptions);
    
    if (results.success) {
        gs.addInfoMessage('Test sync completed successfully!');
        gs.addInfoMessage('Processed: ' + results.ire.processed + ' devices');
        gs.addInfoMessage('Created: ' + results.ire.created + ' CIs');
        gs.addInfoMessage('Updated: ' + results.ire.updated + ' CIs');
        gs.addInfoMessage('Correlation Rate: ' + results.correlation.matchRate);
        
        if (results.ire.errors > 0) {
            gs.addErrorMessage('Encountered ' + results.ire.errors + ' processing errors - check logs');
        }
        
    } else {
        gs.addErrorMessage('Test sync failed: ' + results.error);
    }
    
} catch (e) {
    gs.addErrorMessage('Test sync exception: ' + e.message);
    gs.error('DOE Test Sync UI Action error: ' + e.message);
}