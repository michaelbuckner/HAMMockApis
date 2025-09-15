/**
 * DOE Single Device Test - Background Script
 * 
 * This script allows you to test the DOE Hardware Asset Integration
 * for a single device by providing just the serial number.
 * 
 * Usage Instructions:
 * 1. Navigate to System Definition > Scripts - Background
 * 2. Copy this entire script
 * 3. Modify the SERIAL_NUMBER_TO_TEST variable below
 * 4. Click "Run script"
 * 
 * The script will:
 * - Test API connectivity
 * - Search for the device in both Intune and DeviceHub APIs  
 * - Show correlation results
 * - Build and display the IRE payload
 * - Optionally submit to IRE (set SUBMIT_TO_IRE = true)
 */

// ============================================
// CONFIGURATION - MODIFY THESE VALUES
// ============================================

// Enter the serial number you want to test (using one available in current production API)
var SERIAL_NUMBER_TO_TEST = 'NYC-SN61135'; // Change this to your test serial number

// Set to true to actually submit to IRE, false to just show what would be sent
var SUBMIT_TO_IRE = true; // Set to true when you're ready to test IRE submission

// ============================================
// SCRIPT EXECUTION - DO NOT MODIFY BELOW
// ============================================

try {
    gs.info('=== DOE Single Device Test - Starting ===');
    gs.info('Testing serial number: ' + SERIAL_NUMBER_TO_TEST);
    gs.info('Submit to IRE: ' + (SUBMIT_TO_IRE ? 'YES' : 'NO (dry run)'));
    gs.info('');
    
    // Initialize the integration
    var integration = new DOE_HardwareAssetIntegration();
    
    // Step 1: Test API connectivity
    gs.info('Step 1: Testing API connectivity...');
    var connectivityTest = integration.testConnectivity();
    
    var canProceed = true;
    if (!connectivityTest.intuneAPI || !connectivityTest.deviceHubAPI) {
        gs.error('API Connectivity Issues:');
        for (var i = 0; i < connectivityTest.errors.length; i++) {
            gs.error('  - ' + connectivityTest.errors[i]);
        }
        canProceed = false; // Stop execution if APIs aren't accessible
    }
    if (canProceed) {
        gs.info('✅ Both APIs are accessible');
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
                gs.info('  Device Name: ' + intuneDevices[0].deviceName);
                gs.info('  Manufacturer: ' + intuneDevices[0].manufacturer);
                gs.info('  Model: ' + intuneDevices[0].model);
                gs.info('  OS: ' + intuneDevices[0].operatingSystem);
                gs.info('  Compliance: ' + intuneDevices[0].complianceState);
                gs.info('  Management State: ' + intuneDevices[0].managementState);
            } else {
                gs.info('❌ Device not found in Intune API');
            }
        } else {
            gs.error('Intune API error: ' + intuneResponse.getStatusCode() + ' - ' + intuneResponse.getBody());
        }
    } catch (e) {
        gs.error('Error searching Intune API: ' + e.message);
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
            gs.info('  Asset ID: ' + deviceHubAsset.assetId);
            gs.info('  Asset Tag: ' + deviceHubAsset.assetTag);
            gs.info('  Manufacturer: ' + deviceHubAsset.manufacturer);
            gs.info('  Model: ' + deviceHubAsset.model);
            gs.info('  Category: ' + deviceHubAsset.category);
            gs.info('  Status: ' + deviceHubAsset.status);
            gs.info('  Location: ' + (deviceHubAsset.location ? deviceHubAsset.location.building : 'N/A'));
            gs.info('  Assigned To: ' + (deviceHubAsset.assignedTo ? deviceHubAsset.assignedTo.name : 'N/A'));
            if (deviceHubAsset.purchaseInfo) {
                gs.info('  Purchase Price: $' + deviceHubAsset.purchaseInfo.purchasePrice);
                gs.info('  Purchase Date: ' + deviceHubAsset.purchaseInfo.purchaseDate);
                gs.info('  Warranty Expires: ' + deviceHubAsset.purchaseInfo.warrantyExpiration);
            }
        } else if (deviceHubResponse.getStatusCode() == 404) {
            gs.info('❌ Asset not found in DeviceHub API');
        } else {
            gs.error('DeviceHub API error: ' + deviceHubResponse.getStatusCode() + ' - ' + deviceHubResponse.getBody());
        }
    } catch (e) {
        gs.error('Error searching DeviceHub API: ' + e.message);
    }
    gs.info('');
    
    // Step 4: Show correlation results
    gs.info('Step 4: Data Correlation Results');
    
    var foundDevice = (intuneDevices.length > 0 || deviceHubAsset);
    if (!foundDevice) {
        gs.info('❌ Device not found in either system');
        gs.info('=== Test Complete ===');
    }
    
    if (foundDevice) {
        if (intuneDevices.length > 0 && deviceHubAsset) {
            gs.info('✅ Device found in BOTH systems - Perfect correlation!');
            gs.info('  Correlation Status: matched_serial');
            gs.info('  Correlation Key: ' + SERIAL_NUMBER_TO_TEST);
        } else if (intuneDevices.length > 0) {
            gs.info('⚠️ Device found in Intune ONLY');
            gs.info('  Correlation Status: no_match');
        } else if (deviceHubAsset) {
            gs.info('⚠️ Asset found in DeviceHub ONLY');
            gs.info('  Correlation Status: asset_only');
        }
        gs.info('');
        
        // Step 5: Build IRE payload (if we have Intune device)
        if (intuneDevices.length > 0) {
            gs.info('Step 5: Building IRE Payload');
            
            // Create correlated item structure
            var correlatedItem = {
                intuneDevice: intuneDevices[0],
                deviceHubAsset: deviceHubAsset,
                correlationStatus: deviceHubAsset ? 'matched_serial' : 'no_match',
                correlationKey: deviceHubAsset ? SERIAL_NUMBER_TO_TEST : null
            };
            
            // Build IRE payload using the integration method
            var payload = integration._buildIREPayload(correlatedItem);
            
            if (payload) {
                gs.info('✅ IRE Payload built successfully');
                gs.info('');
                gs.info('IRE Payload Details:');
                gs.info('  CI Class: ' + payload.items[0].className);
                gs.info('  Fields to be sent to CMDB:');
                
                var values = payload.items[0].values;
                var fieldCount = 0;
                for (var field in values) {
                    gs.info('    ' + field + ' = ' + values[field]);
                    fieldCount++;
                }
                
                gs.info('  Total Fields: ' + fieldCount);
                gs.info('');
                gs.info('  Lookup Criteria:');
                for (var j = 0; j < payload.items[0].lookup.length; j++) {
                    var lookup = payload.items[0].lookup[j];
                    for (var lookupField in lookup) {
                        gs.info('    ' + lookupField + ' = ' + lookup[lookupField]);
                    }
                }
                gs.info('');
                
                // Full payload JSON (for debugging)
                gs.info('Complete IRE Payload (JSON):');
                gs.info(JSON.stringify(payload, null, 2));
                gs.info('');
            
                // Step 6: Submit to IRE (if requested)
                if (SUBMIT_TO_IRE) {
                    gs.info('Step 6: Submitting to ServiceNow IRE');
                    
                    var ireResult = integration._submitToIRE(payload);
                    
                    if (ireResult.success) {
                        gs.info('✅ IRE Submission Successful!');
                        gs.info('  Action: ' + (ireResult.created ? 'CREATED new CI' : 'UPDATED existing CI'));
                        gs.info('  CI Sys ID: ' + ireResult.sysId);
                        
                        if (ireResult.response) {
                            gs.info('  IRE Response: ' + JSON.stringify(ireResult.response, null, 2));
                        }
                        
                        // Verify the CI was actually updated by checking the record
                        var ciSysId = ireResult.response && ireResult.response.result && ireResult.response.result.items && ireResult.response.result.items[0] ? ireResult.response.result.items[0].sysId : null;
                        if (ciSysId) {
                            gs.info('');
                            gs.info('Step 7: Verifying CI Update');
                            gs.info('  Checking CI record: ' + ciSysId);
                            
                            var ciGr = new GlideRecord('cmdb_ci_computer');
                            if (ciGr.get(ciSysId)) {
                                gs.info('  Current CI Values:');
                                gs.info('    Install Status: ' + ciGr.getValue('install_status') + ' (Display: ' + ciGr.getDisplayValue('install_status') + ')');
                                gs.info('    RAM: ' + ciGr.getValue('ram') + ' MB');
                                gs.info('    CPU Manufacturer: ' + ciGr.getValue('cpu_manufacturer'));
                                gs.info('    CPU Name: ' + ciGr.getValue('cpu_name'));
                                gs.info('    CPU Speed: ' + ciGr.getValue('cpu_speed') + ' MHz');
                                gs.info('    CPU Count: ' + ciGr.getValue('cpu_count'));
                                gs.info('    CPU Core Count: ' + ciGr.getValue('cpu_core_count'));
                                gs.info('    Discovery Source: ' + ciGr.getDisplayValue('discovery_source'));
                            } else {
                                gs.error('  Could not retrieve CI record with sys_id: ' + ciSysId);
                            }
                        }
                    } else {
                        gs.error('❌ IRE Submission Failed');
                        gs.error('  Error: ' + ireResult.error);
                    }
                } else {
                    gs.info('Step 6: IRE Submission (SKIPPED - Dry Run Mode)');
                    gs.info('ℹ️ To actually submit to IRE, set SUBMIT_TO_IRE = true at the top of this script');
                }
            } else {
                gs.error('❌ Failed to build IRE payload');
            }
        } else {
            gs.info('Step 5: IRE Payload (SKIPPED - No Intune device found)');
        }
        
    } // End foundDevice conditional
    
    } // End canProceed conditional
    
    gs.info('');
    gs.info('=== DOE Single Device Test - Complete ===');
    gs.info('');
    gs.info('Summary:');
    gs.info('  Serial Number: ' + SERIAL_NUMBER_TO_TEST);
    gs.info('  Found in Intune: ' + (intuneDevices.length > 0 ? 'YES' : 'NO'));
    gs.info('  Found in DeviceHub: ' + (deviceHubAsset ? 'YES' : 'NO'));
    gs.info('  Correlation: ' + (intuneDevices.length > 0 && deviceHubAsset ? 'SUCCESS' : 'PARTIAL/NONE'));
    gs.info('  IRE Ready: ' + (intuneDevices.length > 0 ? 'YES' : 'NO'));
    gs.info('  IRE Submitted: ' + (SUBMIT_TO_IRE ? 'YES' : 'NO (DRY RUN)'));
    
} catch (e) {
    gs.error('=== ERROR in Single Device Test ===');
    gs.error('Exception: ' + e.message);
    gs.error('Stack: ' + e.stack);
}