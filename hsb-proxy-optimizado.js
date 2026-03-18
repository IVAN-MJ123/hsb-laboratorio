const express = require('express');
const axios = require('axios');
const app = express();

// Middleware para capturar el body RAW manualmente
app.use((req, res, next) => {
    let data = '';
    req.setEncoding('utf8');
    
    req.on('data', chunk => {
        data += chunk;
        console.log(`📦 Chunk recibido: ${chunk.length} bytes`);
    });
    
    req.on('end', () => {
        console.log(`✅ Body completo recibido: ${data.length} bytes`);
        
        if (data) {
            try {
                req.rawBody = data;
                req.body = JSON.parse(data);
                console.log('✅ JSON parseado exitosamente');
            } catch (e) {
                console.error('❌ Error parseando JSON:', e.message);
                req.body = null;
                req.parseError = e.message;
            }
        } else {
            console.log('⚠️ Body vacío');
            req.body = null;
        }
        next();
    });
    
    req.on('error', (err) => {
        console.error('❌ Error en la petición:', err);
        next(err);
    });
});

// Logging detallado
app.use((req, res, next) => {
    console.log('\n' + '='.repeat(60));
    console.log(`[${new Date().toISOString()}] 📍 ${req.method} ${req.url}`);
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    console.log('Body presente:', !!req.body);
    if (req.body) {
        console.log('resourceType:', req.body.resourceType);
        console.log('type:', req.body.type);
    }
    if (req.parseError) {
        console.log('Error parseo:', req.parseError);
    }
    next();
});

// Configuración del servidor destino
const FHIR_DESTINO = 'http://localhost:8080/fhir';

// Endpoint del Health Service Bus - Versión manual
app.post('/hsb/fhir/Bundle', async (req, res) => {
    console.log('\n🔄 Procesando /hsb/fhir/Bundle...');
    
    // Verificar si hubo error de parseo
    if (req.parseError) {
        return res.status(400).json({
            resourceType: 'OperationOutcome',
            issue: [{
                severity: 'error',
                code: 'invalid',
                diagnostics: `Error parseando JSON: ${req.parseError}`
            }]
        });
    }
    
    // Verificar que hay body
    if (!req.body) {
        console.error('❌ req.body es null o undefined');
        return res.status(400).json({
            resourceType: 'OperationOutcome',
            issue: [{
                severity: 'error',
                code: 'processing',
                diagnostics: 'No se recibió ningún bundle (body vacío)'
            }]
        });
    }
    
    const bundle = req.body;
    
    // Verificar estructura del bundle
    if (!bundle.resourceType) {
        console.error('❌ El bundle no tiene resourceType');
        return res.status(400).json({
            resourceType: 'OperationOutcome',
            issue: [{
                severity: 'error',
                code: 'invalid',
                diagnostics: 'El bundle no tiene resourceType'
            }]
        });
    }
    
    console.log('📦 Bundle recibido:');
    console.log('   resourceType:', bundle.resourceType);
    console.log('   type:', bundle.type);
    console.log('   entries:', bundle.entry?.length || 0);
    console.log('   ID:', bundle.identifier?.value || 'sin ID');
    
    // Validar que sea un Bundle tipo document
    if (bundle.resourceType === 'Bundle' && bundle.type === 'document') {
        console.log('✅ Bundle válido - tipo document');
        
        try {
            // Añadir metadata de trazabilidad
            if (!bundle.meta) bundle.meta = {};
            if (!bundle.meta.tag) bundle.meta.tag = [];
            
            bundle.meta.tag.push({
                system: "http://hospital.local/tags",
                code: "procesado-por-hsb",
                display: "Procesado por Health Service Bus"
            });
            
            // Reenviar al servidor FHIR
            console.log('🔄 Reenviando a servidor FHIR...');
            
            const response = await axios.post(
                `${FHIR_DESTINO}/Bundle`,
                bundle,
                {
                    headers: {
                        'Content-Type': 'application/fhir+json'
                    }
                }
            );
            
            console.log('✅ Bundle entregado al FHIR');
            console.log('Código:', response.status);
            
            res.status(response.status).json({
                resourceType: 'OperationOutcome',
                issue: [{
                    severity: 'information',
                    code: 'success',
                    diagnostics: `Bundle procesado correctamente y enviado a FHIR (${response.status})`
                }]
            });
            
        } catch (error) {
            console.error('❌ Error al reenviar a FHIR:', error.message);
            if (error.response) {
                console.error('Respuesta FHIR:', error.response.data);
            }
            
            res.status(500).json({
                resourceType: 'OperationOutcome',
                issue: [{
                    severity: 'error',
                    code: 'processing',
                    diagnostics: `Error al enviar a FHIR: ${error.message}`
                }]
            });
        }
        
    } else {
        console.error('❌ Bundle inválido:', bundle.resourceType, bundle.type);
        res.status(400).json({
            resourceType: 'OperationOutcome',
            issue: [{
                severity: 'error',
                code: 'invalid',
                diagnostics: `Se esperaba Bundle/document, se recibió ${bundle.resourceType}/${bundle.type}`
            }]
        });
    }
});

// Endpoint de salud mejorado
app.get('/hsb/health', async (req, res) => {
    try {
        const fhirStatus = await axios.get(`${FHIR_DESTINO}/metadata`, { timeout: 2000 });
        res.json({
            status: 'OK',
            timestamp: new Date().toISOString(),
            fhir: {
                conectado: true,
                version: fhirStatus.data?.software?.name || 'desconocida'
            }
        });
    } catch (error) {
        res.json({
            status: 'DEGRADED',
            timestamp: new Date().toISOString(),
            fhir: {
                conectado: false,
                error: error.message
            }
        });
    }
});

// Endpoint de prueba simple
app.get('/hsb/test', (req, res) => {
    res.json({ 
        status: 'HSB funcionando',
        message: 'Usa POST /hsb/fhir/Bundle con Content-Type: application/fhir+json'
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log('\n🚀 Health Service Bus - MODO MANUAL');
    console.log(`   http://localhost:${PORT}`);
    console.log(`   📡 Reenviando a: ${FHIR_DESTINO}`);
    console.log(`   🔍 Endpoints:`);
    console.log(`      POST /hsb/fhir/Bundle - Enviar bundle`);
    console.log(`      GET  /hsb/health - Estado`);
    console.log(`      GET  /hsb/test - Prueba\n`);
});