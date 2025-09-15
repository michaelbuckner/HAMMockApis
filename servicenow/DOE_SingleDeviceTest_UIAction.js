/**
 * DOE Single Device Test - UI Action
 * 
 * This creates a button on forms to test the DOE Hardware Asset Integration
 * for the current device using its serial number (same as background script).
 * 
 * UI Action Configuration:
 * - Name: DOE Single Device Test
 * - Table: alm_hardware
 * - Action name: doe_single_device_test
 * - Client: false (server-side)
 * - Form button: true
 * - List banner button: false
 * - Show insert: false
 * - Show update: true
 * - Show multiple update: false
 * 
 * Condition: gs.hasRole('admin') || gs.hasRole('doe_integration_user')
 */

try {
    // Get the serial number from the current record
    var SERIAL_NUMBER_TO_TEST = current.getValue('serial_number') || current.getValue('asset_tag') || current.getValue('display_name') || '';
    
    if (!SERIAL_NUMBER_TO_TEST) {
        gs.addErrorMessage('No serial number found on this record. Please ensure the record has a serial_number, asset_tag, or display_name field populated.');
        return;
    }
    
    // Set to actually submit to IRE (same as background script when set to true)
    var SUBMIT_TO_IRE = true;
    
    gs.info('=== DOE Single Device Test - UI Action Starting ===');
    gs.info('Testing serial number: ' + SERIAL_NUMBER_TO_TEST + ' from record: ' + current.getDisplayValue());
    gs.info('Submit to IRE: ' + (SUBMIT_TO_IRE ? 'YES' : 'NO (dry run)'));
    gs.info('');
    
    // Initialize the integration
    var integration = new DOE_HardwareAssetIntegration();
    
    // Step 1: Test API connectivity
    gs.info('Step 1: Testing API connectivity...');
    var connectivityTest = integration.testConnectivity();
    
    var canProceed = true;
    if (!connectivityTest.intuneAPI || !connectivityTest.deviceHubAPI) {
        gs.addErrorMessage('API Connectivity Issues - Check system logs for details');
        gs.error('API Connectivity Issues:');
        for (var i = 0; i < connectivityTest.errors.length; i++) {
            gs.error('  - ' + connectivityTest.errors[i]);
        }
        canProceed = false;
    }
    if (canProceed) {
        gs.info('✅ Both APIs are accessible');
        gs.addInfoMessage('APIs are accessible');
    }
    gs.info('');
    
    // Only proceed if APIs are accessible
    if (canProceed) {
        // Step 2: Search for device in Intune API
        gs.info('Step 2: Searching Intune API for serial number: ' + SERIAL_NUMBER_TO_TEST);
        
        var intuneDevices = [];
        try {
            var intuneRequest = new sn_ws.RESTMessageV2();
            var intuneEndpoint = integration.INTUNE_ENDPOINT + '?$filter=' + SERIAL_NUMBER_TO_TEST;
            intuneRequest.setEndpoint(intuneEndpoint);
            intuneRequest.setHttpMethod('GET');
            intuneRequest.setRequestHeader('Accept', 'application/json');
            
            var intuneResponse = intuneRequest.execute();
            if (intuneResponse.getStatusCode() == 200) {
                var intuneData = JSON.parse(intuneResponse.getBody());
                intuneDevices = intuneData.value || [];
                
                if (intuneDevices.length > 0) {
                    gs.info('✅ Found device in Intune API');
                    gs.addInfoMessage('Device found in Intune: ' + intuneDevices[0].deviceName + ' (' + intuneDevices[0].model + ')');
                } else {
                    gs.info('❌ Device not found in Intune API');
                    gs.addWarningMessage('Device not found in Intune API');
                }
            } else {
                gs.error('Intune API error: ' + intuneResponse.getStatusCode() + ' - ' + intuneResponse.getBody());
                gs.addErrorMessage('Intune API error - Check system logs for details');
            }
        } catch (e) {
            gs.error('Error searching Intune API: ' + e.message);
            gs.addErrorMessage('Error searching Intune API: ' + e.message);
        }
        gs.info('');
        
        // Step 3: Search for asset in DeviceHub API  
        gs.info('Step 3: Searching DeviceHub API for serial number: ' + SERIAL_NUMBER_TO_TEST);
        
        var deviceHubAsset = null;
        try {
            var deviceHubRequest = new sn_ws.RESTMessageV2();
            var deviceHubEndpoint = integration.DEVICEHUB_ENDPOINT + '/serial/' + SERIAL_NUMBER_TO_TEST;
            deviceHubRequest.setEndpoint(deviceHubEndpoint);
            deviceHubRequest.setHttpMethod('GET');
            deviceHubRequest.setRequestHeader('Accept', 'application/json');
            
            var deviceHubResponse = deviceHubRequest.execute();
            if (deviceHubResponse.getStatusCode() == 200) {
                deviceHubAsset = JSON.parse(deviceHubResponse.getBody());
                gs.info('✅ Found asset in DeviceHub API');
                gs.addInfoMessage('Asset found in DeviceHub: ' + deviceHubAsset.assetTag + ' (' + deviceHubAsset.model + ')');
            } else if (deviceHubResponse.getStatusCode() == 404) {
                gs.info('❌ Asset not found in DeviceHub API');
                gs.addWarningMessage('Asset not found in DeviceHub API');
            } else {
                gs.error('DeviceHub API error: ' + deviceHubResponse.getStatusCode() + ' - ' + deviceHubResponse.getBody());
                gs.addErrorMessage('DeviceHub API error - Check system logs for details');
            }
        } catch (e) {
            gs.error('Error searching DeviceHub API: ' + e.message);
            gs.addErrorMessage('Error searching DeviceHub API: ' + e.message);
        }
        gs.info('');
        
        // Step 4: Show correlation results and submit to IRE
        var foundDevice = (intuneDevices.length > 0 || deviceHubAsset);
        if (!foundDevice) {
            gs.info('❌ Device not found in either system');
            gs.addWarningMessage('Device not found in either Intune or DeviceHub systems');
        } else {
            if (intuneDevices.length > 0 && deviceHubAsset) {
                gs.addInfoMessage('✅ Device found in BOTH systems - Perfect correlation!');
            } else if (intuneDevices.length > 0) {
                gs.addWarningMessage('⚠️ Device found in Intune ONLY');
            } else if (deviceHubAsset) {
                gs.addWarningMessage('⚠️ Asset found in DeviceHub ONLY');
            }
            
            // Step 5: Submit to IRE if we have Intune device
            if (intuneDevices.length > 0) {
                gs.info('Step 5: Processing IRE submission...');
                
                // Create correlated item structure
                var correlatedItem = {
                    intuneDevice: intuneDevices[0],
                    deviceHubAsset: deviceHubAsset,
                    correlationStatus: deviceHubAsset ? 'matched_serial' : 'no_match',
                    correlationKey: deviceHubAsset ? SERIAL_NUMBER_TO_TEST : null
                };
                
                // Build and submit IRE payload
                var payload = integration._buildIREPayload(correlatedItem);
                
                if (payload) {
                    if (SUBMIT_TO_IRE) {
                        var ireResult = integration._submitToIRE(payload);
                        
                        if (ireResult.success) {
                            var action = ireResult.created ? 'CREATED new CI' : 'UPDATED existing CI';
                            gs.addInfoMessage('✅ IRE Submission Successful! ' + action);
                            gs.info('✅ IRE Submission Successful! Action: ' + action + ', CI Sys ID: ' + ireResult.sysId);
                            
                            // Add link to the CI record if we have the sys_id
                            var ciSysId = ireResult.response && ireResult.response.result && 
                                         ireResult.response.result.items && ireResult.response.result.items[0] ? 
                                         ireResult.response.result.items[0].sysId : null;
                            
                            if (ciSysId) {
                                gs.addInfoMessage('View updated CI: <a href="/nav_to.do?uri=cmdb_ci_computer.do?sys_id=' + ciSysId + '" target="_blank">Open CI Record</a>');
                            }
                        } else {
                            gs.addErrorMessage('❌ IRE Submission Failed: ' + ireResult.error);
                            gs.error('❌ IRE Submission Failed: ' + ireResult.error);
                        }
                    } else {
                        gs.addInfoMessage('IRE payload built successfully - would submit in production mode');
                    }
                } else {
                    gs.addErrorMessage('❌ Failed to build IRE payload');
                    gs.error('❌ Failed to build IRE payload');
                }
            } else {
                gs.addWarningMessage('IRE submission skipped - No Intune device found');
                gs.info('IRE submission skipped - No Intune device found');
            }
        }
    }
    
    gs.info('=== DOE Single Device Test - UI Action Complete ===');
    gs.addInfoMessage('Test completed for ' + SERIAL_NUMBER_TO_TEST + ' - Check system logs for details');
    
} catch (e) {
    gs.error('=== ERROR in DOE Single Device Test UI Action ===');
    gs.error('Exception: ' + e.message);
    gs.error('Stack: ' + e.stack);
    gs.addErrorMessage('Test failed with error: ' + e.message + ' - Check system logs for details');
}