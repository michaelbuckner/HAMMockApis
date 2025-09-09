# DOE Hardware Asset Management - ServiceNow Integration

This directory contains ServiceNow integration components that connect with the DOE Mock APIs deployed at https://hammockapis.sliplane.app/

## 🏗️ Architecture Overview

The integration follows ServiceNow best practices by using the **Identification and Reconciliation Engine (IRE)** for CMDB data integrity:

```
DOE Mock APIs → ServiceNow Script Include → IRE API → CMDB Tables
     ↓                    ↓                  ↓         ↓
  [Intune]         [Data Correlation]   [CI Creation] [cmdb_ci_computer]
  [DeviceHub]      [Field Mapping]     [CI Updates]  [cmdb_ci_mobile_device]
```

## 📁 Components

### 1. **DOE_HardwareAssetIntegration.js** (Script Include)
**Main integration engine** that:
- Fetches data from Intune and DeviceHub APIs
- Correlates devices between systems using serial numbers and asset tags
- Processes data through ServiceNow's IRE for CMDB integration
- Provides comprehensive logging and error handling

**Key Methods:**
- `syncHardwareAssets(options)` - Main synchronization method
- `testConnectivity()` - Tests API connectivity
- `_fetchIntuneDevices(options)` - Retrieves Intune managed devices
- `_fetchDeviceHubAssets(options)` - Retrieves DeviceHub assets
- `_correlateDeviceData()` - Correlates data between systems
- `_processWithIRE()` - Submits data to IRE API

### 2. **DOE_AssetSync_BusinessRule.js** (Business Rule)
**Event-driven integration** that can be triggered by:
- Hardware record insertions/updates
- Asset record changes
- Custom table events

### 3. **DOE_AssetSync_ScheduledJob.js** (Scheduled Job)
**Automated synchronization** for regular data updates:
- Runs on schedule (recommended: daily off-peak hours)
- Includes comprehensive error handling and monitoring
- Creates system events for success/failure tracking
- Sends email notifications on failures

### 4. **DOE_TestSync_UIAction.js** (UI Action)
**Manual testing interface** for administrators:
- Provides one-click testing from ServiceNow UI
- Limited scope for safe testing
- Real-time feedback through info/error messages

## 🔧 Installation Instructions

### Step 1: Create Script Include
1. Navigate to **System Definition > Script Includes**
2. Click **New**
3. Fill in the form:
   - **Name**: `DOE_HardwareAssetIntegration`
   - **API Name**: `DOE_HardwareAssetIntegration`
   - **Description**: `DOE Hardware Asset Management integration with Mock APIs`
   - **Script**: Copy content from `DOE_HardwareAssetIntegration.js`
   - **Active**: ✅ True
   - **Client callable**: ❌ False
4. Click **Submit**

### Step 2: Create Scheduled Job (Optional)
1. Navigate to **System Scheduler > Scheduled Jobs**
2. Click **New**
3. Fill in the form:
   - **Name**: `DOE Hardware Asset Sync`
   - **Run**: Select frequency (Daily recommended)
   - **Time**: Off-peak hours (e.g., 02:00)
   - **Script**: Copy content from `DOE_AssetSync_ScheduledJob.js`
   - **Active**: ✅ True
4. Click **Submit**

### Step 3: Create UI Action for Testing (Optional)
1. Navigate to **System UI > UI Actions**
2. Click **New**
3. Fill in the form:
   - **Name**: `Test DOE Asset Sync`
   - **Table**: `alm_hardware` (or appropriate table)
   - **Action name**: `test_doe_sync`
   - **Form button**: ✅ True
   - **List button**: ✅ True
   - **Client**: ❌ False
   - **Condition**: `gs.hasRole('admin') || gs.hasRole('asset')`
   - **Script**: Copy content from `DOE_TestSync_UIAction.js`
   - **Active**: ✅ True
4. Click **Submit**

### Step 4: Configure Business Rule (Optional)
1. Navigate to **System Definition > Business Rules**
2. Click **New**
3. Configure based on your trigger requirements
4. Use the script from `DOE_AssetSync_BusinessRule.js`

## ⚙️ Configuration Options

### API Endpoints
The integration connects to these endpoints:
- **Intune API**: `https://hammockapis.sliplane.app/api/intune/deviceManagement/managedDevices`
- **DeviceHub API**: `https://hammockapis.sliplane.app/api/devicehub/assets`

### Sync Options
Configure the integration behavior by passing options to `syncHardwareAssets()`:

```javascript
var syncOptions = {
    // Intune API filters
    deviceFilter: 'operatingSystem eq \'ChromeOS\'',  // OData filter
    selectFields: 'deviceName,serialNumber,manufacturer', // Comma-separated
    maxDevices: 100,  // Limit number of devices
    
    // DeviceHub API filters  
    assetCategory: 'chromebook',  // Filter by category
    assetStatus: 'active',        // Filter by status
    building: 'PS 123',          // Filter by building
    maxAssets: 100,              // Limit number of assets
};
```

## 🔍 Data Mapping

### Intune → ServiceNow CMDB
| Intune Field | ServiceNow Field | Notes |
|-------------|------------------|-------|
| `serialNumber` | `serial_number` | Primary identification |
| `deviceName` | `name` | CI name |
| `manufacturer` | `manufacturer` | Device manufacturer |
| `model` | `model_id` | Device model |
| `operatingSystem` | `os` | Operating system |
| `osVersion` | `os_version` | OS version |
| `physicalMemoryInBytes` | `ram` | Converted to GB |
| `totalStorageSpaceInBytes` | `disk_space` | Converted to GB |
| `wiFiMacAddress` | `mac_address` | Network identifier |
| `complianceState` | `compliance_state` | Compliance status |
| `managementState` | `install_status` | Mapped to SN values |
| `enrolledDateTime` | `first_discovered` | Initial discovery |
| `lastSyncDateTime` | `last_discovered` | Last update |

### DeviceHub → ServiceNow CMDB
| DeviceHub Field | ServiceNow Field | Notes |
|----------------|------------------|-------|
| `assetTag` | `asset_tag` | Asset identifier |
| `purchaseInfo.purchasePrice` | `cost` | Asset cost |
| `purchaseInfo.purchaseDate` | `purchase_date` | Purchase date |
| `purchaseInfo.warrantyExpiration` | `warranty_expiration` | Warranty end |
| `location.building` | `location` | Physical location |
| `assignedTo.name` | `assigned_to` | Assigned user |
| `assignedTo.department` | `department` | Department |

## 📊 Monitoring and Logging

### System Events
The integration creates these events for monitoring:
- **Success**: `doe.asset.sync.success`
- **Error**: `doe.asset.sync.error`
- **Exception**: `doe.asset.sync.exception`

### Log Messages
Look for these log prefixes:
- `[DOE_HardwareAssetIntegration]` - Main integration logs
- Check **System Logs > All** for detailed execution logs

### Key Metrics
Monitor these metrics:
- **Correlation Rate**: Percentage of Intune devices matched with DeviceHub assets
- **IRE Success Rate**: Percentage of successful CI creations/updates
- **API Response Times**: Monitor for performance issues

## 🔧 Troubleshooting

### Common Issues

#### 1. API Connectivity Errors
**Symptom**: `Error fetching Intune/DeviceHub data`
**Solution**: 
- Verify API endpoints are accessible
- Check network connectivity from ServiceNow instance
- Use `testConnectivity()` method to diagnose

#### 2. IRE Processing Errors
**Symptom**: `IRE API error: Status 400`
**Solution**:
- Verify CI class names are correct
- Check required field mappings
- Review IRE identification rules

#### 3. Low Correlation Rates
**Symptom**: Many devices show `no_match` correlation status
**Solution**:
- Improve serial number data quality
- Review correlation logic
- Check asset tag naming conventions

#### 4. Performance Issues
**Symptom**: Sync takes too long or times out
**Solution**:
- Reduce batch sizes (`maxDevices`, `maxAssets`)
- Use field selection (`selectFields`)
- Schedule during off-peak hours

### Debugging Steps

1. **Test API Connectivity**:
   ```javascript
   var integration = new DOE_HardwareAssetIntegration();
   var test = integration.testConnectivity();
   gs.info(JSON.stringify(test));
   ```

2. **Run Small Test Batch**:
   ```javascript
   var options = { maxDevices: 5, maxAssets: 5 };
   var results = integration.syncHardwareAssets(options);
   gs.info(JSON.stringify(results, null, 2));
   ```

3. **Check System Logs**:
   - Navigate to **System Logs > All**
   - Filter by Source: `DOE_HardwareAssetIntegration`

## 🚀 Advanced Usage

### Custom Data Transformations
Extend the `_buildIREPayload()` method to add custom field mappings:

```javascript
// Add custom fields to IRE payload
if (device.customField) {
    values.u_custom_field = device.customField;
}
```

### Custom Correlation Logic
Modify `_correlateDeviceData()` to implement custom matching rules:

```javascript
// Add custom correlation logic
if (!correlatedItem.deviceHubAsset) {
    // Try custom matching logic here
}
```

### Integration with Other Systems
The Script Include can be extended to integrate with additional data sources by adding new fetch methods and correlation logic.

## 📋 System Properties

Create these system properties for configuration:

| Property | Default | Description |
|----------|---------|-------------|
| `doe.api.base.url` | `https://hammockapis.sliplane.app` | Base API URL |
| `doe.sync.batch.size` | `100` | Default batch size |
| `doe.sync.enabled` | `true` | Enable/disable sync |
| `doe.last.successful.sync` | - | Timestamp of last successful sync |

## 🔐 Security Considerations

1. **API Access**: Ensure ServiceNow instance can access the Hammock APIs
2. **User Permissions**: Limit UI Action access to appropriate roles
3. **Data Privacy**: Review what data is being synchronized
4. **Error Handling**: Sensitive information should not be logged
5. **IRE Permissions**: Ensure proper CMDB write permissions

## 📈 Performance Recommendations

1. **Batch Size**: Start with 100 devices/assets, adjust based on performance
2. **Field Selection**: Use `selectFields` to limit data transfer
3. **Scheduling**: Run during off-peak hours
4. **Monitoring**: Set up alerts for sync failures
5. **Caching**: Consider caching frequently accessed data

## 🆘 Support

For issues with this integration:

1. Check ServiceNow system logs
2. Verify API connectivity using `testConnectivity()`
3. Review IRE identification rules
4. Test with small data sets first
5. Contact your ServiceNow administrator

## 📚 References

- [ServiceNow IRE Documentation](https://docs.servicenow.com/bundle/utah-servicenow-platform/page/product/configuration-management/concept/ire.html)
- [CMDB Instance API](https://docs.servicenow.com/bundle/utah-api-reference/page/integrate/inbound-rest/concept/cmdb-instance-api.html)
- [ServiceNow REST API Best Practices](https://docs.servicenow.com/bundle/utah-application-development/page/integrate/web-services-apis/concept/c_RESTBestPractices.html)