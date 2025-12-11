// Autor: Jason Sandi – Optimizado para CDP / Arctic Bunker

const express = require('express');
const multer = require('multer');
const nodemailer = require('nodemailer');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

// Rutas de imágenes
// Usa logoblancocdp.png como logo superior
const LOGO_PATH = path.join(__dirname, 'public', 'logoblancocdp.png');
const FOOTER_PATH = path.join(__dirname, 'public', 'footer.png');

// Logs iniciales
console.log('Ruta esperada del logo:', LOGO_PATH);
console.log('¿Logo existe al arrancar?', fs.existsSync(LOGO_PATH));
console.log('Ruta esperada del footer:', FOOTER_PATH);
console.log('¿Footer existe al arrancar?', fs.existsSync(FOOTER_PATH));

// Config SMTP
const transporter = nodemailer.createTransport({
  host: 'mail.smtp2go.com',
  port: 2525,
  secure: false,
  auth: {
    user: 'notificationspf365@powerform365.top',
    pass: '7U5Fy1yXYXuVr294',
  },
});

// Asegura espacio en la página (crea nueva si hace falta)
function ensureSpace(pdfDoc, page, y, neededSpace) {
  if (y < neededSpace) {
    const newPage = pdfDoc.addPage([600, 800]);
    return { page: newPage, y: 760 };
  }
  return { page, y };
}

// Título de sección con línea azul
function drawSectionHeader(pdfDoc, page, y, title, fontBold) {
  let r = ensureSpace(pdfDoc, page, y, 100);
  page = r.page;
  y = r.y;

  page.drawText(title, {
    x: 40,
    y,
    size: 13,
    font: fontBold,
    color: rgb(0, 0.25, 0.6),
  });

  page.drawLine({
    start: { x: 40, y: y - 2 },
    end: { x: 560, y: y - 2 },
    thickness: 1,
    color: rgb(0, 0.25, 0.6),
  });

  return { page, y: y - 28 };
}

// Tabla estilo Excel (gris claro / blanco)
function drawTable(pdfDoc, page, y, rows, font, fontBold) {
  const startX = 40;
  const rowHeight = 20;
  const labelWidth = 210;
  const valueWidth = 320;

  for (let i = 0; i < rows.length; i++) {
    let r = ensureSpace(pdfDoc, page, y, rowHeight + 60);
    page = r.page;
    y = r.y;

    const row = rows[i];
    const bgColor = i % 2 === 0 ? rgb(0.95, 0.95, 0.95) : rgb(1, 1, 1);

    // Fondo fila
    page.drawRectangle({
      x: startX,
      y: y - rowHeight,
      width: labelWidth + valueWidth,
      height: rowHeight,
      color: bgColor,
    });

    // Etiqueta
    page.drawText(row.label, {
      x: startX + 6,
      y: y - 13,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    });

    // Valor
    page.drawText(row.value || '', {
      x: startX + labelWidth + 10,
      y: y - 13,
      size: 10,
      font,
      color: rgb(0, 0, 0),
    });

    y -= rowHeight + 2;
  }

  return { page, y };
}

// Footer con imagen centrada en cada página
async function drawFooterImage(pdfDoc, imagePath) {
  if (!fs.existsSync(imagePath)) {
    console.warn('⚠ No se encontró la imagen del footer:', imagePath);
    return;
  }

  const footerBytes = fs.readFileSync(imagePath);
  let footerImage;

  try {
    footerImage = await pdfDoc.embedPng(footerBytes);
  } catch (err) {
    console.error('❌ Error incrustando footer PNG:', err);
    return;
  }

  const pages = pdfDoc.getPages();

  // Altura deseada del footer: 2 cm
  const FOOTER_HEIGHT_CM = 2;
  const FOOTER_HEIGHT_PT = FOOTER_HEIGHT_CM * 28.35; // ≈ 56.7 pt

  pages.forEach((p) => {
    const { width } = p.getSize(); // ancho total de la página (600 pt en tu caso)

    // Forzamos a:
    // - ocupar TODO el ancho
    // - tener exactamente ~2 cm de alto
    // Nota: esto puede comprimir/estirar un poco la imagen en vertical.
    p.drawImage(footerImage, {
      x: 0,
      y: 0, // pegado al borde inferior
      width: width,
      height: FOOTER_HEIGHT_PT,
    });
  });

  console.log('Footer ajustado a 2cm de alto y ancho completo.');
}


// Ruta que recibe el formulario
app.post('/api/puestamarcha', upload.any(), async (req, res) => {
  try {
    console.log('== Nueva solicitud a /api/puestamarcha ==');

    const fields = {};
    const filesByField = {};

    // Clasificar archivos
    for (const file of req.files || []) {
      if (file.fieldname === 'factura') {
        filesByField.factura = file;
      } else if (file.fieldname === 'fotos') {
        if (!filesByField.fotos) filesByField.fotos = [];
        filesByField.fotos.push(file);
      } else if (file.fieldname === 'fotos_refrigeracion') {
        if (!filesByField.fotos_refrigeracion) {
          filesByField.fotos_refrigeracion = [];
        }
        filesByField.fotos_refrigeracion.push(file);
      }else if (file.fieldname === 'foto_vacio') {
      filesByField.foto_vacio = file;
      }
      
    }

    // Campos de texto
    for (const [key, value] of Object.entries(req.body || {})) {
      fields[key] = value;
    }

    // Crear PDF
    const pdfDoc = await PDFDocument.create();

    // Cargar logo al generar PDF
    let logoBytes = null;
    if (fs.existsSync(LOGO_PATH)) {
      console.log('Logo encontrado al generar PDF.');
      logoBytes = fs.readFileSync(LOGO_PATH);
    } else {
      console.warn('Logo NO encontrado al generar PDF en:', LOGO_PATH);
    }

    let page = pdfDoc.addPage([600, 800]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Encabezado azul
    page.drawRectangle({
      x: 0,
      y: 740,
      width: 600,
      height: 60,
      color: rgb(0, 0.25, 0.6),
    });

    // Insertar logo (si existe y se puede) - más pequeño
    if (logoBytes) {
      try {
        const logoImage = await pdfDoc.embedPng(logoBytes);
        const logoDims = logoImage.scale(1);
        const maxHeight = 30; // 🔽 antes 50 -> logo más pequeño
        const scale = maxHeight / logoDims.height;
        const scaled = logoImage.scale(scale);

        page.drawImage(logoImage, {
          x: 20,
          y: 745,
          width: scaled.width,
          height: scaled.height,
        });
        console.log('Logo insertado correctamente en el PDF.');
      } catch (e) {
        console.error('Error al incrustar el logo en el PDF:', e);
      }
    }

    page.drawText(
      'Reporte de Puesta en Marcha – Data Center / Arctic Bunker',
      {
        x: 120,
        y: 765,
        size: 14,
        font: fontBold,
        color: rgb(1, 1, 1),
      }
    );

    let y = 720;

    // 1. Datos generales del equipo
    let r = drawSectionHeader(
      pdfDoc,
      page,
      y,
      '1. Datos generales del equipo',
      fontBold
    );
    page = r.page;
    y = r.y;

    r = drawTable(
    pdfDoc,
    page,
    y,
    [
     { label: 'Cliente final', value: fields.cliente_final || '' },
     {
      label: 'Ubicación de instalación',
      value: fields.ubicacion_instalacion || '',
     },
     { label: 'Fecha de instalación', value: fields.fecha_instalacion || '' },
     {
      label: 'Fecha puesta en marcha',
      value: fields.fecha_puesta_marcha || '',
     },
     {
      label: 'Técnico puesta en marcha',
      value: fields.tecnico_puesta_marcha || '',
     },
     {
      label: 'Correo para envío de reporte',
      value: fields.correo_reporte || '',
     },
    ],
   font,
   fontBold
   );

    page = r.page;
    y = r.y - 10;

    // 2. Datos del cliente
    r = drawSectionHeader(pdfDoc, page, y, '2. Datos del cliente', fontBold);
    page = r.page;
    y = r.y;

    r = drawTable(
      pdfDoc,
      page,
      y,
      [
        { label: 'Cliente final', value: fields.cliente_final || '' },
        {
          label: 'Ubicación de instalación',
          value: fields.ubicacion_instalacion || '',
        },
        { label: 'Fecha de instalación', value: fields.fecha_instalacion || '' },
        {
          label: 'Fecha puesta en marcha',
          value: fields.fecha_puesta_marcha || '',
        },
        {
          label: 'Técnico puesta en marcha',
          value: fields.tecnico_puesta_marcha || '',
        },
      ],
      font,
      fontBold
    );
    page = r.page;
    y = r.y - 10;

    // 3. Condiciones previas
    r = drawSectionHeader(
      pdfDoc,
      page,
      y,
      '3. Condiciones previas',
      fontBold
    );
    page = r.page;
    y = r.y;

    r = drawTable(
      pdfDoc,
      page,
      y,
      [
        {
          label: 'Alimentación eléctrica OK',
          value: fields.alimentacion_ok ? 'Sí' : 'No',
        },
        { label: 'Calibre cable (AWG)', value: fields.calibre_cable_awg || '' },
        {
          label: 'Corriente breaker (A)',
          value: fields.corriente_breaker || '',
        },
        {
          label: 'Tierra física OK',
          value: fields.tierra_ok ? 'Sí' : 'No',
        },
        {
          label: 'Medición tierra/neutro',
          value: fields.medicion_tierra_neutro || '',
        },
        {
          label: 'Medición tierra física',
          value: fields.medicion_tierra_fisica || '',
        },
        {
          label: 'Verificación tierra',
          value: fields.verificacion_tierra || '',
        },
        {
          label: 'Drenajes conectados',
          value: fields.drenajes_ok ? 'Sí' : 'No',
        },
        {
          label: 'Entrada agua deshum.',
          value: fields.tuberia_agua_deshumidificador || '',
        },
        {
          label: 'Bomba de condensado',
          value: fields.bomba_condensado || '',
        },
        { label: 'Drenaje de agua', value: fields.drenaje_agua || '' },
        {
          label: 'Conexiones frigoríficas OK',
          value: fields.conexiones_frig_ok ? 'Sí' : 'No',
        },
        { label: 'Diámetro línea baja', value: fields.diametro_baja || '' },
        { label: 'Diámetro línea alta', value: fields.diametro_alta || '' },
        {
          label: 'Distancia evap/cond',
          value: fields.distancia_evap_cond || '',
        },
        {
          label: 'Diferencia de altura',
          value: fields.diferencia_altura || '',
        },
        {
          label: 'Temp. ambiente inicial (°C)',
          value: fields.temp_ambiente_inicial || '',
        },
        { label: 'Humedad inicial (%)', value: fields.humedad_inicial || '' },
        {
          label: 'Sistema sin fugas',
          value: fields.sistema_sin_fugas ? 'Sí' : 'No',
        },
        { label: 'Presión N2', value: fields.presion_n2 || '' },
        { label: 'Vacío (micrones)', value: fields.vacio_micrones || '' },
      ],
      font,
      fontBold
    );
    page = r.page;
    y = r.y - 10;

    // 4. Configuración eléctrica
    r = drawSectionHeader(
      pdfDoc,
      page,
      y,
      '4. Configuración eléctrica',
      fontBold
    );
    page = r.page;
    y = r.y;

    r = drawTable(
      pdfDoc,
      page,
      y,
      [
        { label: 'Voltaje medido', value: fields.voltaje_medido || '' },
        { label: 'Corriente R', value: fields.corriente_r || '' },
        { label: 'Corriente S', value: fields.corriente_s || '' },
        { label: 'Corriente T', value: fields.corriente_t || '' },
      ],
      font,
      fontBold
    );
    page = r.page;
    y = r.y - 10;

    // 5. Configuración de refrigeración
    r = drawSectionHeader(
      pdfDoc,
      page,
      y,
      '5. Configuración de refrigeración',
      fontBold
    );
    page = r.page;
    y = r.y;

    r = drawTable(
      pdfDoc,
      page,
      y,
      [
        {
          label: 'Tipo de refrigerante',
          value: fields.tipo_refrigerante || '',
        },
        {
          label: 'Cantidad de refrigerante',
          value: fields.cantidad_refrigerante || '',
        },
        { label: 'Presión de succión', value: fields.presion_succion || '' },
        { label: 'Presión de descarga', value: fields.presion_descarga || '' },
        { label: 'Subenfriamiento', value: fields.subenfriamiento || '' },
        { label: 'Sobrecalentamiento', value: fields.sobrecalentamiento || '' },
        {
          label: 'Temp. aire de retorno',
          value: fields.temp_aire_retorno || '',
        },
        {
          label: 'Temp. aire de suministro',
          value: fields.temp_aire_suministro || '',
        },
        {
          label: 'Temp. ambiente exterior',
          value: fields.temp_ambiente_exterior || '',
        },
      ],
      font,
      fontBold
    );
    page = r.page;
    y = r.y - 10;

    // 6. Control y sensores
    r = drawSectionHeader(
      pdfDoc,
      page,
      y,
      '6. Control y sensores',
      fontBold
    );
    page = r.page;
    y = r.y;

    r = drawTable(
      pdfDoc,
      page,
      y,
      [
        {
          label: 'Setpoint temperatura',
          value: fields.setpoint_temp || '',
        },
        {
          label: 'Setpoint humedad',
          value: fields.setpoint_humedad || '',
        },
        {
          label: 'Alarmas configuradas',
          value: fields.alarmas_configuradas || '',
        },
        {
          label: '¿Cuáles alarmas?',
          value: fields.alarmas_cuales || '',
        },
        { label: 'Comunicación', value: fields.comunicacion || '' },
        { label: 'Protocolo', value: fields.protocolo || '' },
      ],
      font,
      fontBold
    );
    page = r.page;
    y = r.y - 10;

    // 7. Verificación de funcionamiento
    r = drawSectionHeader(
      pdfDoc,
      page,
      y,
      '7. Verificación de funcionamiento',
      fontBold
    );
    page = r.page;
    y = r.y;

    r = drawTable(
      pdfDoc,
      page,
      y,
      [
        { label: 'Compresor 1', value: fields.compresor1 || '' },
        { label: 'Compresor 2', value: fields.compresor2 || '' },
        { label: 'Ventiladores RPM', value: fields.ventiladores_rpm || '' },
        {
          label: 'Humidificador',
          value: fields.humidificador_estado || '',
        },
        {
          label: 'Resistencia deshumidificación',
          value: fields.resistencia_deshumidificacion || '',
        },
        {
          label: 'Prueba alarma alta temperatura',
          value: fields.prueba_alarma_alta_temp || '',
        },
      ],
      font,
      fontBold
    );
    page = r.page;
    y = r.y - 10;

    // 8. Observaciones
    r = drawSectionHeader(pdfDoc, page, y, '8. Observaciones', fontBold);
    page = r.page;
    y = r.y;

    r = drawTable(
      pdfDoc,
      page,
      y,
      [{ label: 'Observaciones', value: fields.observaciones || '' }],
      font,
      fontBold
    );
    page = r.page;
    y = r.y - 20;

    // Firma
    // Firmas (técnico y cliente / usuario final)
if (fields.firma || fields.firma_cliente) {
  const r2 = ensureSpace(pdfDoc, page, y, 220);
  page = r2.page;
  y = r2.y;

  const labelY = y - 10;
  const sigScale = 0.35;

  // Firma del técnico
  if (fields.firma) {
    try {
      const firmaBase64 = fields.firma.split(',')[1];
      const firmaBytes = Buffer.from(firmaBase64, 'base64');
      const firmaImage = await pdfDoc.embedPng(firmaBytes);
      const firmaDims = firmaImage.scale(sigScale);

      page.drawText('Firma del técnico:', {
        x: 40,
        y: labelY,
        size: 11,
        font: fontBold,
        color: rgb(0, 0, 0),
      });

      page.drawImage(firmaImage, {
        x: 40,
        y: labelY - 10 - firmaDims.height,
        width: firmaDims.width,
        height: firmaDims.height,
      });
    } catch (e) {
      console.error('Error al insertar firma del técnico:', e);
    }
  }

  // Firma del cliente / usuario final
  if (fields.firma_cliente) {
    try {
      const firmaCliBase64 = fields.firma_cliente.split(',')[1];
      const firmaCliBytes = Buffer.from(firmaCliBase64, 'base64');
      const firmaCliImage = await pdfDoc.embedPng(firmaCliBytes);
      const firmaCliDims = firmaCliImage.scale(sigScale);

      const xRight = 320; // bloque derecho en la misma línea

      page.drawText('Firma del cliente / usuario final:', {
        x: xRight,
        y: labelY,
        size: 11,
        font: fontBold,
        color: rgb(0, 0, 0),
      });

      page.drawImage(firmaCliImage, {
        x: xRight,
        y: labelY - 10 - firmaCliDims.height,
        width: firmaCliDims.width,
        height: firmaCliDims.height,
      });
     } catch (e) {
      console.error('Error al insertar firma del cliente:', e);
        }
      }
    }


    // Footer con imagen centrada en cada página (más pequeño)
    await drawFooterImage(pdfDoc, FOOTER_PATH);

    const pdfBytes = await pdfDoc.save();

    // Adjuntos
    const attachments = [
      {
        filename: 'reporte_puesta_marcha.pdf',
        content: pdfBytes,
      },
    ];

    if (filesByField.factura) {
      attachments.push({
        filename: filesByField.factura.originalname || 'factura.pdf',
        content: filesByField.factura.buffer,
        contentType: filesByField.factura.mimetype,
      });
    }

    if (filesByField.fotos_refrigeracion) {
      for (const foto of filesByField.fotos_refrigeracion) {
        attachments.push({
          filename: foto.originalname || 'foto_refrigeracion.jpg',
          content: foto.buffer,
          contentType: foto.mimetype,
        });
      }
    }

    if (filesByField.fotos) {
      for (const foto of filesByField.fotos) {
        attachments.push({
          filename: foto.originalname || 'foto_evidencia.jpg',
          content: foto.buffer,
          contentType: foto.mimetype,
        });
      }
    }

    if (filesByField.foto_vacio) {
        attachments.push({
          filename: filesByField.foto_vacio.originalname || 'foto_vacio.jpg',
          content: filesByField.foto_vacio.buffer,
          contentType: filesByField.foto_vacio.mimetype,
        });
    }


    console.log('Total adjuntos a enviar:', attachments.length);

    // Enviar correo a ambos destinatarios
    try {
      console.log(
        'Enviando correo a soporte@arcticbunker.com y jsandi@cdpenergy.com...'
      );
      
      // Construir lista de destinatarios
      const toList = ['soporte@arcticbunker.com', 'jsandi@cdpenergy.com'];
        if (fields.correo_reporte) {
      const extra = String(fields.correo_reporte).trim();
        if (extra) {
          toList.push(extra);
        }
        }

      console.log('Enviando correo a:', toList);

      const info = await transporter.sendMail({
        from: 'notificationspf365@powerform365.top',
          to: toList,
          subject: 'Nuevo Reporte de Puesta en Marcha – Arctic Bunker / CDP',
          text:
           'Se adjunta reporte profesional de puesta en marcha y archivos adjuntos.',
         attachments,
        });

      console.log('Correo enviado correctamente. MessageId:', info.messageId);
      res.status(200).json({ ok: true });
    } catch (emailErr) {
      console.error('Error enviando correo:', emailErr);
      res
        .status(500)
        .json({ ok: false, error: 'Error enviando correo. Ver servidor.' });
    }
  } catch (err) {
    console.error('Error en /api/puestamarcha:', err);
    res
      .status(500)
      .json({ ok: false, error: 'Error generando PDF o enviando correo' });
  }
});

// Servir frontend
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
