# DOE Integration Execute - UI Action Configuration

This document provides step-by-step instructions to create a UI Action that adds an "Execute DOE Integration" button to ServiceNow forms to perform actual integration for the current record.

## UI Action Configuration

### Basic Settings

1. **Navigate to:** System Definition > UI Actions
2. **Click:** New
3. **Configure the following fields:**

| Field | Value |
|-------|--------|
| **Name** | Execute DOE Integration |
| **Table** | alm_hardware |
| **Action name** | doe_execute_integration |
| **Active** | ✓ (checked) |
| **Client** | ☐ (unchecked - server-side action) |

### Button Placement

| Field | Value |
|-------|--------|
| **Form button** | ✓ (checked) |
| **List banner button** | ☐ (unchecked) |
| **List choice** | ☐ (unchecked) |
| **Form link** | ☐ (unchecked) |
| **Show insert** | ☐ (unchecked) |
| **Show update** | ✓ (checked) |
| **Show multiple update** | ☐ (unchecked) |

### Security & Visibility

| Field | Value |
|-------|--------|
| **Condition** | `gs.hasRole('admin') || gs.hasRole('doe_integration_user')` |
| **Script** | *Copy the entire content from DOE_SingleDeviceTest_UIAction.js* |

## Installation Steps

### Step 1: Create the UI Action

1. Navigate to **System Definition > UI Actions**
2. Click **New**
3. Fill in all the configuration values from the tables above
4. Copy the script content from `DOE_SingleDeviceTest_UIAction.js` into the **Script** field
5. Click **Submit**

### Step 2: Verify Prerequisites

The UI Action depends on the following:

- ✅ `DOE_HardwareAssetIntegration` Script Include must exist
- ✅ Target table must have a `serial_number` or `asset_tag` field
- ✅ User must have `admin` or `doe_integration_user` role

### Step 3: Test the Button

1. Navigate to **Asset > Hardware Assets** (alm_hardware table)
2. Open a hardware asset record that has a serial number populated
3. You should see an **Execute DOE Integration** button at the bottom of the form
4. Click the button to execute the integration for that specific asset

## Usage

### How It Works

1. **Button Click:** User clicks "Execute DOE Integration" button on a form
2. **Serial Extraction:** Script automatically gets the serial number from the current record
3. **API Connectivity:** Tests connectivity to both Intune and DeviceHub APIs
4. **Data Fetching:** Fetches current device data from both external systems
5. **Correlation:** Correlates data between Intune and DeviceHub
6. **IRE Processing:** Submits to ServiceNow IRE to update the current CI record
7. **Record Update:** Updates the current record with external data
8. **Form Refresh:** Automatically refreshes the form to show updated data
9. **User Feedback:** Shows detailed results via info/warning/error messages

### User Experience

- ✅ **Success Messages:** Green info messages for successful operations
- ⚠️ **Warning Messages:** Yellow warning messages for partial results  
- ❌ **Error Messages:** Red error messages for failures
- 📝 **System Logs:** Detailed logging in System Logs for troubleshooting

### Expected Results

**Perfect Correlation (Both Systems):**
```
✅ Integration completed successfully! Record has been updated with external data.
Updated fields: ram, cpu_manufacturer, cpu_name, cpu_speed, cpu_count, cpu_core_count
🔗 Perfect correlation: Found in both Intune and DeviceHub
[Form automatically refreshes to show updated data]
```

**Partial Correlation (Intune Only):**
```
✅ Integration completed successfully! Record has been updated with external data.
Updated fields: ram, cpu_manufacturer, cpu_name, cpu_speed, cpu_count, cpu_core_count
🔗 Partial correlation: Found in Intune only
[Form automatically refreshes to show updated data]
```

**No External Data:**
```
✅ Integration completed successfully! No updates needed - record is already current.
🔗 No correlation: Device not found in external systems
```

**Integration Failure:**
```
❌ Integration failed: API connectivity issues
API Issue: Intune API returned status 500
API Issue: DeviceHub API error: Connection timeout
```

## Troubleshooting

### Common Issues

1. **Button Doesn't Appear**
   - Check user has required role (`admin` or `doe_integration_user`)
   - Verify UI Action is active
   - Ensure you're on the correct table
   - Verify record is in update mode (not insert mode)

2. **"No serial number found" Error**
   - Record must have `serial_number`, `asset_tag`, or `display_name` field populated
   - Field must contain a valid value (for alm_hardware records)
   - Check field permissions

3. **Integration Fails**
   - Check `DOE_HardwareAssetIntegration` Script Include has `processDevice` method
   - Verify API endpoints are accessible
   - Check system logs for detailed error messages
   - Ensure IRE endpoint is configured correctly

4. **Form Doesn't Refresh**
   - Check browser console for JavaScript errors
   - Verify user has update permissions on the record
   - Form refresh requires successful IRE submission

### Advanced Configuration

**Multiple Tables Support:**
To use on multiple tables, create separate UI Actions for each table or use a global UI Action:

```javascript
// Condition for global UI Action
current.getTableName() == 'alm_hardware' || 
current.getTableName() == 'cmdb_ci_computer' ||
current.getTableName() == 'cmdb_ci_server'
```

**Custom Field Mapping:**
The UI Action checks these fields in order for alm_hardware table:

```javascript
// alm_hardware field mapping (current implementation)
var serialNumber = current.getValue('serial_number') || 
                   current.getValue('asset_tag') || 
                   current.getValue('display_name') || '';

// For other tables, modify as needed:
var serialNumber = current.getValue('serial_number') || 
                   current.getValue('asset_tag') || 
                   current.getValue('name') || '';
```

## Security Considerations

- UI Action runs server-side with system privileges
- Restricted to users with appropriate roles
- All API calls logged for audit purposes
- No sensitive data exposed in user messages
- Detailed logging available in System Logs

## Key Differences from Background Script

This UI Action provides **actual integration execution** compared to the Background Script's testing functionality:

| Feature | Background Script | UI Action |
|---------|-------------------|-----------|
| **Purpose** | Testing and validation | **Actual integration execution** |
| **Record Updates** | Read-only testing | **Updates current CI record** |
| **Form Integration** | Standalone script | **Integrated with current form** |
| **User Context** | Manual serial entry | **Automatic from current record** |
| **Form Refresh** | No refresh | **Automatic form refresh** |
| **IRE Submission** | Optional testing | **Always executes for found devices** |
| **User Feedback** | System logs only | **Visual feedback + form updates** |
| **Workflow** | Development/testing | **Production integration** |

**When to Use Each:**
- **Background Script:** Development, testing, troubleshooting specific devices
- **UI Action:** Production use, end-user integration, record-specific processing