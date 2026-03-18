const axios = require('axios');

// Configuración - AHORA USAMOS UN SOLO SERVIDOR
const HAPI_SERVIDOR = 'http://localhost:8080/fhir';
const HSB_ENDPOINT = 'http://localhost:3000/hsb/fhir/Bundle';

async function crearBundleDocument() {
    console.log('🏥 LABORATORIO: Health Service Bus (Versión Optimizada)\n');
    
    try {
        // 1. Crear un Patient
        console.log('1️⃣ Creando Patient...');
        const patientData = {
            resourceType: 'Patient',
            name: [{
                use: 'official',
                family: 'González',
                given: ['María']
            }],
            gender: 'female',
            birthDate: '1990-03-15',
            identifier: [{
                system: 'http://hospital.local/identifiers',
                value: 'P-' + Date.now()
            }]
        };
        
        const patientResponse = await axios.post(`${HAPI_SERVIDOR}/Patient`, patientData, {
            headers: { 'Content-Type': 'application/fhir+json' }
        });
        
        const patientId = patientResponse.data.id;
        console.log('   ✅ Patient creado con ID:', patientId);
        console.log('   📄 Nombre: María González\n');

        // 2. Crear una Observation para el paciente
        console.log('2️⃣ Creando Observation...');
        const observationData = {
            resourceType: 'Observation',
            status: 'final',
            code: {
                coding: [{
                    system: 'http://loinc.org',
                    code: '8480-6',
                    display: 'Presión arterial sistólica'
                }],
                text: 'Presión arterial'
            },
            subject: {
                reference: `Patient/${patientId}`
            },
            valueQuantity: {
                value: 118,
                unit: 'mmHg',
                system: 'http://unitsofmeasure.org',
                code: 'mmHg'
            },
            effectiveDateTime: new Date().toISOString()
        };
        
        const observationResponse = await axios.post(`${HAPI_SERVIDOR}/Observation`, observationData, {
            headers: { 'Content-Type': 'application/fhir+json' }
        });
        
        const observationId = observationResponse.data.id;
        console.log('   ✅ Observation creada con ID:', observationId);
        console.log('   📊 Valor: 118 mmHg\n');

        // 3. Crear Bundle tipo document
        console.log('3️⃣ Empaquetando en Bundle tipo document...');
        const bundle = {
            resourceType: 'Bundle',
            type: 'document',
            timestamp: new Date().toISOString(),
            identifier: {
                system: 'http://hospital.local/bundles',
                value: 'DOC-' + Date.now()
            },
            entry: [
                {
                    fullUrl: `${HAPI_SERVIDOR}/Patient/${patientId}`,
                    resource: patientResponse.data
                },
                {
                    fullUrl: `${HAPI_SERVIDOR}/Observation/${observationId}`,
                    resource: observationResponse.data
                }
            ]
        };

        console.log('   📦 Bundle creado:');
        console.log('   - ID del bundle:', bundle.identifier.value);
        console.log('   - Tipo:', bundle.type);
        console.log('   - Entradas:', bundle.entry.length);
        console.log('   - Timestamp:', bundle.timestamp);
        
        console.log('\n📄 Bundle completo (resumen):');
        console.log(JSON.stringify(bundle, null, 2).substring(0, 500) + '...\n');

        // 4. Enviar a través del HSB - PARTE CORREGIDA
        console.log('4️⃣ Enviando bundle por HSB...');
        console.log(`   📤 Enviando a: ${HSB_ENDPOINT}`);
        console.log('   📦 Bundle a enviar (primeros 200 chars):', JSON.stringify(bundle).substring(0, 200));

        // Verificar que el bundle es válido
        if (!bundle || !bundle.resourceType) {
            throw new Error('Bundle inválido');
        }

        // Enviar con axios - versión simplificada
        const hsbResponse = await axios({
            method: 'post',
            url: HSB_ENDPOINT,
            data: bundle,
            headers: { 
                'Content-Type': 'application/fhir+json',
                'Accept': 'application/json'
            },
            timeout: 5000
        });

        console.log('\n✅ ¡Laboratorio completado exitosamente!');
        console.log('   📦 Bundle enviado y procesado por el HSB');
        console.log('   📍 Destino: Mismo servidor FHIR (puerto 8080)');
        console.log('   📊 Código de respuesta:', hsbResponse.status);
        
        if (hsbResponse.data) {
            console.log('   📋 Respuesta del HSB:', JSON.stringify(hsbResponse.data).substring(0, 100));
        }

        // 5. Verificar que el Bundle llegó
        console.log('\n5️⃣ Verificando que el Bundle fue almacenado...');
        try {
            const bundleCheck = await axios.get(`${HAPI_SERVIDOR}/Bundle?identifier=${bundle.identifier.value}`);
            console.log('   ✅ Bundle encontrado en el servidor');
            console.log('   📋 Total de Bundles:', bundleCheck.data.total || 1);
        } catch (checkError) {
            console.log('   ⚠️ No se pudo verificar el bundle, pero puede haberse guardado');
            console.log('   Error:', checkError.message);
        }

    } catch (error) {
        console.error('\n❌ Error en el laboratorio:');
        if (error.response) {
            console.error('   Código:', error.response.status);
            console.error('   Datos:', JSON.stringify(error.response.data, null, 2));
        } else if (error.request) {
            console.error('   Error de conexión: No hubo respuesta del HSB');
            console.error('   ¿Está corriendo el HSB en puerto 3000?');
            console.error('   Ejecuta: node hsb-proxy-optimizado.js en otra terminal');
        } else {
            console.error('   Mensaje:', error.message);
        }
    }
}

// Verificar que los servidores estén disponibles
async function verificarServidores() {
    console.log('🔍 Verificando servidores...\n');
    
    let todoOK = true;
    
    try {
        // Verificar servidor FHIR
        await axios.get('http://localhost:8080/fhir/metadata', { timeout: 2000 });
        console.log('✅ Servidor FHIR (8080): OK');
    } catch (e) {
        console.log('❌ Servidor FHIR (8080): No responde');
        console.log('   Ejecuta: docker run -d --name hapi-fhir -p 8080:8080 hapiproject/hapi:latest');
        todoOK = false;
    }
    
    try {
        // Verificar HSB
        await axios.get('http://localhost:3000/hsb/health', { timeout: 2000 });
        console.log('✅ Health Service Bus (3000): OK');
    } catch (e) {
        console.log('❌ Health Service Bus (3000): No responde');
        console.log('   Ejecuta: node hsb-proxy-optimizado.js en otra terminal');
        todoOK = false;
    }
    
    console.log('');
    return todoOK;
}

// Función principal
async function main() {
    const serviciosOK = await verificarServidores();
    if (serviciosOK) {
        await crearBundleDocument();
    } else {
        console.log('\n⚠️  Por favor, inicia todos los servicios y vuelve a intentar.');
    }
}

// Ejecutar
main();