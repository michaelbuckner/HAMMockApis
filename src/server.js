const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const intuneRoutes = require('./routes/intune');
const devicehubRoutes = require('./routes/devicehub');

const app = express();
const PORT = process.env.PORT || 3200;

app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    message: 'DOE Hardware Asset Management POC - Mock APIs',
    version: '2.0.0',
    description: 'Mock APIs for Intune device management and DeviceHub asset information',
    endpoints: {
      intune: '/api/intune',
      devicehub: '/api/devicehub'
    },
    documentation: {
      intune: 'Microsoft Graph API compatible endpoints for device management',
      devicehub: 'Custom DeviceHub API with extended asset specifications and management'
    }
  });
});

app.use('/api/intune', intuneRoutes);
app.use('/api/devicehub', devicehubRoutes);

app.listen(PORT, () => {
  console.log(`DOE Mock API server running on port ${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  - Microsoft Intune: http://localhost:${PORT}/api/intune`);
  console.log(`  - DeviceHub: http://localhost:${PORT}/api/devicehub`);
  console.log(`  - API Documentation: http://localhost:${PORT}/`);
});