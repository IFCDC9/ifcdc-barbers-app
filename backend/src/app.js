const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const servicesRoutes = require('./routes/services.routes');
const locationsRoutes = require('./routes/locations.routes');
const availabilityRoutes = require('./routes/availability.routes');
const appointmentsRoutes = require('./routes/appointments.routes');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/services', servicesRoutes);
app.use('/locations', locationsRoutes);
app.use('/availability', availabilityRoutes);
app.use('/appointments', appointmentsRoutes);

module.exports = app;
