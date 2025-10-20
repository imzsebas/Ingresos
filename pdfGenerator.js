/**
 * Convierte un número a su representación en letras (español colombiano)
 * @param {number} num - Número a convertir
 * @returns {string} Número en letras
 */
function numeroALetras(num) {
  const unidades = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  const decenas = ['', '', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const especiales = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
  const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  if (num === 0) return 'CERO PESOS';
  if (num === 100) return 'CIEN';
  function convertirGrupo(n) {
    if (n === 0) return '';
    if (n < 10) return unidades[n];
    if (n >= 10 && n < 20) return especiales[n - 10];
    if (n >= 20 && n < 100) {
      const dec = Math.floor(n / 10);
      const uni = n % 10;
      if (uni === 0) return decenas[dec];
      if (dec === 2) return 'VEINTI' + unidades[uni];
      return decenas[dec] + ' Y ' + unidades[uni];
    }
    if (n >= 100 && n < 1000) {
      const cen = Math.floor(n / 100);
      const resto = n % 100;
      if (n === 100) return 'CIEN';
      return centenas[cen] + (resto > 0 ? ' ' + convertirGrupo(resto) : '');
    }
    return '';
  }
  const entero = Math.floor(num);
  let resultado = '';
  const millones = Math.floor(entero / 1000000);
  if (millones > 0) {
    if (millones === 1) {
      resultado += 'UN MILLÓN ';
    } else {
      resultado += convertirGrupo(millones) + ' MILLONES ';
    }
  }
  const miles = Math.floor((entero % 1000000) / 1000);
  if (miles > 0) {
    if (miles === 1) {
      resultado += 'MIL ';
    } else {
      resultado += convertirGrupo(miles) + ' MIL ';
    }
  }
  const unidadesFinal = entero % 1000;
  if (unidadesFinal > 0) {
    resultado += convertirGrupo(unidadesFinal);
  }
  return (resultado.trim() + ' PESOS').trim();
}

/**
 * Genera el HTML del PDF con formato de comprobante de ingreso
 * @param {Object} datos - Objeto con la información de la tabla
 * @returns {string} HTML formateado para el PDF
 */
function generarHTMLPDF(datos) {
  const totalGeneral = datos.totales.general;
  const totalEnLetras = numeroALetras(totalGeneral);
  const hasEfectivo = datos.totales.efectivo.some(t => t > 0);
  const hasTransferencia = datos.totales.transferencia.some(t => t > 0);
  let html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        * {
          margin: 2px;
          padding: 0;
          box-sizing: border-box;
          max-width: 210mm; /* Ajustado para mejor compatibilidad con A4 */
        }
        body {
          font-family: Arial, sans-serif;
          padding: 10px;
          color: #000;
          max-width: 210mm;
        }
        .comprobante {
          border: 1px solid black;
          padding: 5px;
        }
        .header {
          background-color: #006400;
          color: white;
          padding: 8px;
          text-align: center;
          font-weight: bold;
          font-size: 14px;
        }
        .numero-comprobante {
          background-color: #006400;
          color: white;
          padding: 5px 8px;
          font-size: 12px;
        }
        .fila {
          display: flex;
          border-bottom: 1px solid #000;
        }
        .campo {
          padding: 8px;
          border-right: 1px solid #000;
          font-size: 11px;
        }
        .campo:last-child {
          border-right: none;
        }
        .campo-label {
          font-weight: bold;
          display: inline-block;
          margin-right: 5px;
        }
        .ciudad {
          width: 50%;
        }
        .fecha-campos {
          width: 60%;
          display: flex;
          text-align: start;
        }
        .fecha-campo {
          flex: 1;
          text-align: start;
          border-right: 1px solid #000;
        }
        .fecha-campo:last-child {
          border-right: none;
        }
        .recibido {
          width: 85%;
        }
        .monto {
          width: 15%;
          background-color: #d4edda;
        }
        .direccion, .suma-letras, .concepto {
          width: 100%;
        }
        .suma-letras {
          background-color: #d4edda;
        }
        .metodos-pago {
          display: flex;
        }
        .metodo {
          flex: 1;
          text-align: center;
          border-right: 1px solid #000;
        }
        .metodo:last-child {
          border-right: none;
        }
        .tabla-contable {
          width: 100%;
          border-collapse: collapse;
          margin-top: 0;
        }
        .tabla-contable th,
        .tabla-contable td {
          border: 1px solid #000;
          padding: 6px;
          text-align: center;
          font-size: 10px;
        }
        .tabla-contable th {
          background-color: #d4edda;
          font-weight: bold;
        }
        .fila-naranja {
          background-color: #f4a460;
        }
        .fila-total {
          font-weight: bold;
        }
        .firma-section {
          background-color: #d4edda;
          padding: 8px;
          text-align: center;
          font-size: 10px;
          font-weight: bold;
        }
        .efectivo-marcado {
          font-weight: bold;
          background-color: #fff;
          padding: 2px 5px;
        }
      </style>
    </head>
    <body>
      <div class="comprobante">
        <!-- Header -->
        <div class="header">COMPROBANTE DE INGRESO</div>  
        <!-- Ciudad y Fecha -->
        <div class="fila">
          <div class="campo ciudad">
            <span class="campo-label">Ciudad:</span> Montería
          </div>
          <div class="fecha-campos">
            <div class="campo fecha-campo" style=" display: flex; justify-content: center;">
              <span class="campo-label" style="color: #000000ff;">Fecha</span>
            </div>
            <div class="campo fecha-campo">
              <span class="campo-label" style="color: #a5a5a5a8;">Dia:</span> ${datos.fecha.split('/')[0]}
            </div>
            <div class="campo fecha-campo">
              <span class="campo-label" style="color: #a5a5a5a8;">Mes:</span> ${datos.fecha.split('/')[1]}
            </div>
            <div class="campo fecha-campo">
              <span class="campo-label" style="color: #a5a5a5a8;">Año:</span> ${datos.fecha.split('/')[2]}
            </div>
          </div>
        </div>
        <!-- Recibido de -->
        <div class="fila">
          <div class="campo recibido">
            <span class="campo-label">Recibido de:</span> Hermanos Iglesia en Montería
          </div>
          <div class="campo monto">
            <span class="campo-label" style="color: #006400; font-weight: bold;">$</span> ${totalGeneral.toLocaleString('es-CO')}
          </div>
        </div>
        <!-- La suma de (en letras) -->
        <div class="fila">
          <div class="campo suma-letras">
            <span class="campo-label">La suma de (en letras):</span> ${totalEnLetras} <span class="campo-label">m/cte</span>
          </div>
        </div>
        <!-- Por concepto de -->
        <div class="fila">
          <div class="campo concepto">
            <span class="campo-label">Por concepto de:</span> Diezmos y ofrendas
          </div>
        </div>
        <!-- Métodos de pago -->
        <div class="fila">
          <div class="metodos-pago">
            <div class="campo metodo">
              <span class="${hasEfectivo ? 'efectivo-marcado' : ''}">✓ Efectivo</span>
            </div>
          </div>
        </div>
        <!-- Tabla contable -->
        <table class="tabla-contable" style="width: 99%;">
          <thead>
            <tr style="background-color: #d4edda;">
              <th>Código P.U.C.</th>
              <th>Cuenta</th>
              <th>Débitos</th>
              <th>Créditos</th>
              <th colspan="2" style="background-color: #d4edda;">Firma y Sello</th>
            </tr>
          </thead>
          <tbody>
  `;
  // Agregar fila de Caja General (Débito)
  html += `
            <tr>
              <td>1105-05</td>
              <td>Caja General</td>
              <td>$${totalGeneral.toLocaleString('es-CO')}</td>
              <td></td>
              <td rowspan="${datos.columnas.length + 3}" style="width: 31%; background-color: #d4edda;"></td>
            </tr>
  `;
  // Agregar filas de cada columna (Créditos)
  datos.columnas.forEach((col, i) => {
    const totalColumna = datos.totales.efectivo[i] + datos.totales.transferencia[i];
    if (totalColumna > 0) {
      html += `
            <tr>
              <td>${col.codigoPUC || ''}</td>
              <td>${col.nombre}</td>
              <td></td>
              <td>$${totalColumna.toLocaleString('es-CO')}</td>
            </tr>
      `;
    }
  });
  // Fila de totales
  html += `
            <tr class="fila-total">
              <td></td>
              <td style="background-color: #f4a460;">TOTAL</td>
              <td style="background-color: #f4a460;">$${totalGeneral.toLocaleString('es-CO')}</td>
              <td style="background-color: #f4a460;">$${totalGeneral.toLocaleString('es-CO')}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </body>
    </html>
  `;
  return html;
}