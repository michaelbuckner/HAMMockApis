/**
 * Test DOE_HardwareAssetIntegration Script Include
 * 
 * This script tests if the DOE_HardwareAssetIntegration Script Include
 * is properly deployed and has the processDevice method.
 * 
 * Usage Instructions:
 * 1. Navigate to System Definition > Scripts - Background
 * 2. Copy this entire script
 * 3. Click "Run script"
 * 
 * This will verify the Script Include is working before using the UI Action.
 */

try {
    gs.info('=== Testing DOE_HardwareAssetIntegration Script Include ===');
    
    // Test 1: Can we instantiate the Script Include?
    gs.info('Test 1: Instantiating Script Include...');
    var integration;
    try {
        integration = new DOE_HardwareAssetIntegration();
        gs.info('✅ Successfully created DOE_HardwareAssetIntegration instance');
    } catch (e) {
        gs.error('❌ Failed to instantiate DOE_HardwareAssetIntegration: ' + e.message);
        gs.error('This means the Script Include is not properly deployed or has syntax errors');
        throw e;
    }
    
    // Test 2: Does it have the required methods?
    gs.info('');
    gs.info('Test 2: Checking for required methods...');
    
    var requiredMethods = [
        'syncHardwareAssets',
        'testConnectivity', 
        'processDevice',
        '_buildIREPayload',
        '_submitToIRE'
    ];
    
    var missingMethods = [];
    for (var i = 0; i < requiredMethods.length; i++) {
        var methodName = requiredMethods[i];
        if (typeof integration[methodName] === 'function') {
            gs.info('✅ Method found: ' + methodName);
        } else {
            gs.error('❌ Method missing: ' + methodName);
            missingMethods.push(methodName);
        }
    }
    
    if (missingMethods.length > 0) {
        gs.error('Missing methods: ' + missingMethods.join(', '));
        gs.error('The Script Include is incomplete. Please check the deployment.');
        throw new Error('Required methods missing from Script Include');
    }
    
    // Test 3: Can we call testConnectivity?
    gs.info('');
    gs.info('Test 3: Testing API connectivity...');
    try {
        var connectivityResult = integration.testConnectivity();
        gs.info('Connectivity test result: ' + JSON.stringify(connectivityResult));
        
        if (connectivityResult.intuneAPI && connectivityResult.deviceHubAPI) {
            gs.info('✅ Both APIs are accessible');
        } else {
            gs.warn('⚠️ API connectivity issues detected:');
            for (var j = 0; j < connectivityResult.errors.length; j++) {
                gs.warn('  - ' + connectivityResult.errors[j]);
            }
        }
    } catch (e) {
        gs.error('❌ Error testing connectivity: ' + e.message);
        gs.error('Stack: ' + e.stack);
    }
    
    // Test 4: Can we call processDevice with a test serial?
    gs.info('');
    gs.info('Test 4: Testing processDevice method with dummy serial...');
    try {
        // Use a test serial that won't be found (to avoid side effects)
        var testResult = integration.processDevice('TEST-SERIAL-NOT-FOUND', 'dummy-sys-id');
        gs.info('processDevice test result: ' + JSON.stringify(testResult));
        
        if (testResult && typeof testResult === 'object') {
            gs.info('✅ processDevice method returned valid result object');
            
            // Check expected properties
            var expectedProps = ['success', 'updated', 'error', 'correlationStatus'];
            for (var k = 0; k < expectedProps.length; k++) {
                var prop = expectedProps[k];
                if (testResult.hasOwnProperty(prop)) {
                    gs.info('  ✅ Property found: ' + prop);
                } else {
                    gs.warn('  ⚠️ Property missing: ' + prop);
                }
            }
        } else {
            gs.error('❌ processDevice returned invalid result: ' + testResult);
        }
    } catch (e) {
        gs.error('❌ Error testing processDevice: ' + e.message);
        gs.error('Stack: ' + e.stack);
    }
    
    gs.info('');
    gs.info('=== DOE_HardwareAssetIntegration Test Complete ===');
    gs.info('If all tests pass, the UI Action should work correctly.');
    gs.info('If any tests fail, fix the Script Include before using the UI Action.');
    
} catch (e) {
    gs.error('=== CRITICAL ERROR in Script Include Test ===');
    gs.error('Exception: ' + e.message);
    gs.error('Stack: ' + e.stack);
    gs.error('');
    gs.error('Action Required: Fix the DOE_HardwareAssetIntegration Script Include before proceeding');
}