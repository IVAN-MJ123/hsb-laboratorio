const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// Configuración del servidor destino
const FHIR_DESTINO = 'http://localhost:8081/fhir';

// Middleware para loggear todas las peticiones
app.use((req, res, next) => {
    console.log(`\n[${new Date().toISOString()}] 📨 Petición recibida: ${req.method} ${req.url}`);
    next();
});

// Endpoint del Health Service Bus
app.post('/hsb/fhir/:tipo', async (req, res) => {
    const tipo = req.params.tipo;  // Patient, Observation, Bundle
    const bundle = req.body;
    
    console.log('\n📦 Bundle recibido en HSB:');
    console.log('Tipo de recurso:', bundle.resourceType);
    console.log('Tipo de bundle:', bundle.type);
    console.log('Número de entradas:', bundle.entry?.length || 0);
    
    // Validar que sea un Bundle tipo document
    if (bundle.resourceType === 'Bundle' && bundle.type === 'document') {
        console.log('✅ Bundle tipo document válido');
        
        try {
            // Reenviar al servidor destino
            console.log(`🔄 Reenviando a servidor destino: ${FHIR_DESTINO}/${tipo}`);
            
            const response = await axios.post(
                `${FHIR_DESTINO}/${tipo}`,
                bundle,
                {
                    headers: {
                        'Content-Type': 'application/fhir+json'
                    }
                }
            );
            
            console.log('✅ Bundle entregado al destino');
            console.log('Código de respuesta:', response.status);
            
            res.status(response.status).json(response.data);
            
        } catch (error) {
            console.error('❌ Error al entregar bundle:');
            console.error('Mensaje:', error.message);
            if (error.response) {
                console.error('Respuesta del servidor:', error.response.data);
            }
            
            res.status(500).json({
                resourceType: 'OperationOutcome',
                issue: [{
                    severity: 'error',
                    code: 'processing',
                    diagnostics: error.message
                }]
            });
        }
    } else {
        console.error('❌ Error: No es un Bundle tipo document');
        res.status(400).json({
            resourceType: 'OperationOutcome',
            issue: [{
                severity: 'error',
                code: 'invalid',
                diagnostics: 'Se esperaba un Bundle tipo document'
            }]
        });
    }
});

// Endpoint de salud
app.get('/hsb/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        destino: FHIR_DESTINO
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log('🚀 Health Service Bus corriendo en:');
    console.log(`   http://localhost:${PORT}`);
    console.log(`   📡 Reenviando a: ${FHIR_DESTINO}`);
    console.log(`   🔍 Endpoints:`);
    console.log(`      POST http://localhost:${PORT}/hsb/fhir/Bundle`);
    console.log(`      GET  http://localhost:${PORT}/hsb/health`);
});