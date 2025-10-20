/**
 * Referencias a elementos del DOM
 */
const encabezado = document.getElementById('encabezado');
const tbody = document.querySelector('#tablaIngresos tbody');
const filaTotales = document.getElementById('filaTotales');
const bodyDistribucion = document.getElementById('bodyDistribucion');

/**
 * Almacenar códigos P.U.C. de cada columna
 */
const codigosPUC = ['4170-05', '4170-10', '4170-15-2'];

/**
 * Almacenar conceptos de distribución personalizados
 */
let conceptosPersonalizados = [];

/**
 * Establecer fecha inicial
 */
function actualizarFecha() {
  const fechaInput = document.getElementById('fechaInput').value;
  let fecha;
  if (fechaInput) {
    // Crear objeto Date desde el input, asegurando la zona horaria de Colombia (UTC-5)
    const [year, month, day] = fechaInput.split('-').map(Number);
    const fechaLocal = new Date(year, month - 1, day); // Meses en JS son 0-based
    fecha = fechaLocal.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' });
  } else {
    // Usar fecha actual en zona horaria de Colombia
    fecha = new Date().toLocaleDateString('es-CO', { timeZone: 'America/Bogota' });
  }
  document.getElementById('fecha').textContent = fecha;
  actualizarTotales();
}
// Inicializar el input con la fecha actual en Colombia
const today = new Date();
const offset = today.getTimezoneOffset();
const colombiaDate = new Date(today.getTime() - (offset + 5 * 60) * 60 * 1000); // Ajustar a UTC-5
document.getElementById('fechaInput').valueAsDate = colombiaDate;
actualizarFecha();

/**
 * Formatea un número con separadores de miles para visualización
 */
function formatNumberInput(input) {
  let value = input.value.replace(/\./g, ''); // Eliminar puntos existentes
  if (value === '' || isNaN(value)) {
    input.value = '';
    return;
  }
  const num = parseFloat(value);
  if (num < 0) {
    input.value = '';
    alert('No se permiten valores negativos');
    return;
  }
  input.value = num.toLocaleString('es-CO', { minimumFractionDigits: 0 });
}

/**
 * Guardar datos en localStorage
 */
function guardarDatos() {
  const datos = obtenerDatosTabla();
  localStorage.setItem('tablaIngresos', JSON.stringify(datos));
  localStorage.setItem('conceptosPersonalizados', JSON.stringify(conceptosPersonalizados));
}

/**
 * Cargar datos desde localStorage
 */
function cargarDatos() {
  const datosGuardados = localStorage.getItem('tablaIngresos');
  const conceptosGuardados = localStorage.getItem('conceptosPersonalizados');
  if (datosGuardados) {
    const datos = JSON.parse(datosGuardados);
    // Restaurar columnas
    while (encabezado.children.length > datos.columnas.length) {
      eliminarUltimaColumna();
    }
    datos.columnas.forEach((col, i) => {
      if (i >= encabezado.children.length) {
        const th = document.createElement('th');
        th.innerHTML = `${col.nombre}${col.codigoPUC ? `<span class="codigo-puc">${col.codigoPUC}</span>` : ''}`;
        encabezado.appendChild(th);
        codigosPUC.push(col.codigoPUC || '');
        filaTotales.appendChild(document.createElement('td')).innerHTML = 'Efectivo: $0<br>Transferencia: $0<br>Total: $0';
      }
    });
    // Restaurar filas
    datos.filas.forEach(filaData => {
      const fila = document.createElement('tr');
      filaData.forEach((celdaData, i) => {
        const celda = document.createElement('td');
        const div = document.createElement('div');
        div.className = 'celda-input';
        const input = document.createElement('input');
        input.type = 'text'; // Usar text para permitir formato
        input.value = celdaData.valor ? celdaData.valor.toLocaleString('es-CO') : '';
        input.placeholder = '0';
        input.setAttribute('aria-label', `Valor para ${encabezado.children[i].textContent.trim()}`);
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `trans-${Date.now()}-${i}`;
        checkbox.checked = celdaData.esTransferencia;
        const label = document.createElement('label');
        label.htmlFor = checkbox.id;
        label.textContent = 'T';
        label.title = 'Transferencia';
        input.addEventListener('input', () => {
          formatNumberInput(input);
          actualizarTotales();
        });
        checkbox.addEventListener('change', actualizarTotales);
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            agregarFila();
            const inputs = tbody.querySelectorAll('input[type="text"]');
            inputs[inputs.length - encabezado.children.length].focus();
          }
        });
        div.appendChild(input);
        div.appendChild(checkbox);
        div.appendChild(label);
        celda.appendChild(div);
        fila.appendChild(celda);
      });
      tbody.appendChild(fila);
    });
    // Restaurar fecha desde datos guardados
    if (datos.fecha) {
      const [day, month, year] = datos.fecha.split('/').map(Number);
      const fechaLocal = new Date(year, month - 1, day);
      document.getElementById('fechaInput').valueAsDate = fechaLocal;
      actualizarFecha();
    }
    actualizarTotales();
  }
  if (conceptosGuardados) {
    conceptosPersonalizados = JSON.parse(conceptosGuardados);
    conceptosPersonalizados.forEach(concepto => {
      const fila = document.createElement('tr');
      fila.setAttribute('data-concepto', concepto.id);
      fila.innerHTML = `
        <td>${concepto.nombre}</td>
        <td>${concepto.porcentaje}%</td>
        <td class="monto-distribucion">$0</td>
        <td><input type="number" class="input-aproximado" min="0" placeholder="" oninput="actualizarTotalesDistribucion()" aria-label="Monto aproximado para ${concepto.nombre}"></td>
        <td><button class="btn-eliminar" onclick="eliminarConcepto('${concepto.id}')">Eliminar</button></td>
      `;
      bodyDistribucion.appendChild(fila);
    });
    actualizarTotales();
  }
}
window.onload = cargarDatos;

/**
 * Agrega una nueva fila a la tabla
 */
function agregarFila() {
  const fila = document.createElement('tr');
  const columnas = encabezado.children.length;
  for (let i = 0; i < columnas; i++) {
    const celda = document.createElement('td');
    const div = document.createElement('div');
    div.className = 'celda-input';
    const input = document.createElement('input');
    input.type = 'text'; // Usar text para permitir formato
    input.placeholder = '0';
    input.setAttribute('aria-label', `Valor para ${encabezado.children[i].textContent.trim()}`);
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `trans-${Date.now()}-${i}`;
    const label = document.createElement('label');
    label.htmlFor = checkbox.id;
    label.textContent = 'T';
    label.title = 'Transferencia';
    input.addEventListener('input', () => {
      formatNumberInput(input);
      actualizarTotales();
    });
    checkbox.addEventListener('change', actualizarTotales);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        agregarFila();
        const inputs = tbody.querySelectorAll('input[type="text"]');
        inputs[inputs.length - columnas].focus();
      }
    });
    div.appendChild(input);
    div.appendChild(checkbox);
    div.appendChild(label);
    celda.appendChild(div);
    fila.appendChild(celda);
  }
  tbody.appendChild(fila);
  actualizarTotales();
}

/**
 * Actualiza los totales de cada columna y el total general
 */
function actualizarTotales() {
  const columnas = encabezado.children.length;
  const totalesEfectivo = Array(columnas).fill(0);
  const totalesTransferencia = Array(columnas).fill(0);
  tbody.querySelectorAll('tr').forEach(fila => {
    const celdas = fila.querySelectorAll('td');
    celdas.forEach((celda, i) => {
      const input = celda.querySelector('input[type="text"]');
      const checkbox = celda.querySelector('input[type="checkbox"]');
      const valor = parseFloat(input.value.replace(/\./g, '')) || 0;
      if (checkbox.checked) {
        totalesTransferencia[i] += valor;
      } else {
        totalesEfectivo[i] += valor;
      }
    });
  });
  filaTotales.innerHTML = '';
  for (let i = 0; i < columnas; i++) {
    const celda = document.createElement('td');
    const total = totalesEfectivo[i] + totalesTransferencia[i];
    celda.innerHTML = `
      Efectivo: $${totalesEfectivo[i].toLocaleString('es-CO')}<br>
      Transferencia: $${totalesTransferencia[i].toLocaleString('es-CO')}<br>
      Total: $${total.toLocaleString('es-CO')}
    `;
    filaTotales.appendChild(celda);
  }
  const totalGeneral = [...totalesEfectivo, ...totalesTransferencia].reduce((a, b) => a + b, 0);
  document.getElementById('totalGeneral').textContent = `Caja General (1105-05): $${totalGeneral.toLocaleString('es-CO')}`;
  actualizarDistribucion(totalesEfectivo, totalesTransferencia);
  guardarDatos();
}

/**
 * Agrega una nueva columna a la tabla
 */
function agregarColumna() {
  const nombre = document.getElementById('nuevoNombreColumna').value.trim();
  const codigoPUC = document.getElementById('nuevoCodigoPUC').value.trim();
  if (!nombre) {
    alert('Por favor ingresa el nombre de la columna');
    return;
  }
  const th = document.createElement('th');
  th.innerHTML = `
    ${nombre}
    ${codigoPUC ? `<span class="codigo-puc">${codigoPUC}</span>` : ''}
  `;
  encabezado.appendChild(th);
  codigosPUC.push(codigoPUC || '');
  tbody.querySelectorAll('tr').forEach(fila => {
    const celda = document.createElement('td');
    const div = document.createElement('div');
    div.className = 'celda-input';
    const input = document.createElement('input');
    input.type = 'text'; // Usar text para permitir formato
    input.placeholder = '0';
    input.setAttribute('aria-label', `Valor para ${nombre}`);
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `trans-${Date.now()}-${fila.rowIndex}`;
    const label = document.createElement('label');
    label.htmlFor = checkbox.id;
    label.textContent = 'T';
    label.title = 'Transferencia';
    input.addEventListener('input', () => {
      formatNumberInput(input);
      actualizarTotales();
    });
    checkbox.addEventListener('change', actualizarTotales);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        agregarFila();
        const inputs = tbody.querySelectorAll('input[type="text"]');
        inputs[inputs.length - encabezado.children.length].focus();
      }
    });
    div.appendChild(input);
    div.appendChild(checkbox);
    div.appendChild(label);
    celda.appendChild(div);
    fila.appendChild(celda);
  });
  const celdaTotal = document.createElement('td');
  celdaTotal.innerHTML = 'Efectivo: $0<br>Transferencia: $0<br>Total: $0';
  filaTotales.appendChild(celdaTotal);
  document.getElementById('nuevoNombreColumna').value = '';
  document.getElementById('nuevoCodigoPUC').value = '';
  actualizarTotales();
}

/**
 * Elimina la última columna de la tabla
 */
function eliminarUltimaColumna() {
  const columnas = encabezado.children.length;
  if (columnas <= 1) {
    alert('Debe haber al menos una columna');
    return;
  }
  if (!confirm('¿Estás seguro de eliminar la última columna?')) {
    return;
  }
  encabezado.removeChild(encabezado.lastElementChild);
  filaTotales.removeChild(filaTotales.lastElementChild);
  codigosPUC.pop();
  tbody.querySelectorAll('tr').forEach(fila => {
    fila.removeChild(fila.lastElementChild);
  });
  actualizarTotales();
}

/**
 * Actualiza la tabla de distribución de ingresos
 */
function actualizarDistribucion(totalesEfectivo, totalesTransferencia) {
  const columnas = encabezado.children.length;
  let indiceVotoArriendo = -1;
  encabezado.querySelectorAll('th').forEach((th, index) => {
    const texto = th.textContent.trim().toLowerCase();
    if (texto.includes('voto') && texto.includes('arriendo')) {
      indiceVotoArriendo = index;
    }
  });
  let totalSinVotoArriendo = 0;
  let totalVotoArriendo = 0;
  for (let i = 0; i < columnas; i++) {
    const totalColumna = totalesEfectivo[i] + totalesTransferencia[i];
    if (i === indiceVotoArriendo) {
      totalVotoArriendo = totalColumna;
    } else {
      totalSinVotoArriendo += totalColumna;
    }
  }
  const diezmoDiezmo = (totalSinVotoArriendo * 0.20) + (totalVotoArriendo * 0.10);
  const ofrendaJulio = totalSinVotoArriendo * 0.05;
  const ofrendaObrero = totalSinVotoArriendo * 0.10;
  const necesidadesDiversas = totalSinVotoArriendo * 0.10;
  const filas = bodyDistribucion.querySelectorAll('tr');
  filas[0].querySelector('.monto-distribucion').textContent = `${diezmoDiezmo.toLocaleString('es-CO')}`;
  filas[1].querySelector('.monto-distribucion').textContent = `${ofrendaJulio.toLocaleString('es-CO')}`;
  filas[2].querySelector('.monto-distribucion').textContent = `${ofrendaObrero.toLocaleString('es-CO')}`;
  filas[3].querySelector('.monto-distribucion').textContent = `${necesidadesDiversas.toLocaleString('es-CO')}`;
  conceptosPersonalizados.forEach(concepto => {
    const monto = totalSinVotoArriendo * (concepto.porcentaje / 100);
    const fila = bodyDistribucion.querySelector(`tr[data-concepto="${concepto.id}"]`);
    if (fila) {
      fila.querySelector('.monto-distribucion').textContent = `${monto.toLocaleString('es-CO')}`;
    }
  });
  actualizarTotalesDistribucion();
}

/**
 * Actualiza los totales de distribución basándose en los montos aproximados
 */
function actualizarTotalesDistribucion() {
  const columnas = encabezado.children.length;
  const totalesEfectivo = Array(columnas).fill(0);
  const totalesTransferencia = Array(columnas).fill(0);
  tbody.querySelectorAll('tr').forEach(fila => {
    const celdas = fila.querySelectorAll('td');
    celdas.forEach((celda, i) => {
      const input = celda.querySelector('input[type="text"]');
      const checkbox = celda.querySelector('input[type="checkbox"]');
      const valor = parseFloat(input.value.replace(/\./g, '')) || 0;
      if (checkbox.checked) {
        totalesTransferencia[i] += valor;
      } else {
        totalesEfectivo[i] += valor;
      }
    });
  });
  const totalGeneral = [...totalesEfectivo, ...totalesTransferencia].reduce((a, b) => a + b, 0);
  let totalDistribucion = 0;
  bodyDistribucion.querySelectorAll('.input-aproximado').forEach(input => {
    const valor = parseFloat(input.value) || 0;
    if (valor < 0) {
      input.value = 0;
      alert('No se permiten valores negativos en los montos aproximados');
    }
    totalDistribucion += valor;
  });
  const saldoRestante = totalGeneral - totalDistribucion;
  document.getElementById('totalDistribucion').innerHTML = `<strong>${totalDistribucion.toLocaleString('es-CO')}</strong>`;
  document.getElementById('saldoRestante').innerHTML = `<strong>${saldoRestante.toLocaleString('es-CO')}</strong>`;
  guardarDatos();
}

/**
 * Agrega un concepto personalizado de distribución
 */
function agregarConceptoDistribucion() {
  const nombre = document.getElementById('nuevoConceptoNombre').value.trim();
  const porcentaje = parseFloat(document.getElementById('nuevoPorcentaje').value);
  if (!nombre) {
    alert('Por favor ingresa el nombre del concepto');
    return;
  }
  if (isNaN(porcentaje) || porcentaje <= 0 || porcentaje > 100) {
    alert('Por favor ingresa un porcentaje válido (entre 0 y 100)');
    return;
  }
  const id = `concepto-${Date.now()}`;
  conceptosPersonalizados.push({ id, nombre, porcentaje });
  const fila = document.createElement('tr');
  fila.setAttribute('data-concepto', id);
  fila.innerHTML = `
    <td>${nombre}</td>
    <td>${porcentaje}%</td>
    <td class="monto-distribucion">$0</td>
    <td><input type="number" class="input-aproximado" min="0" placeholder="" oninput="actualizarTotalesDistribucion()" aria-label="Monto aproximado para ${nombre}"></td>
    <td><button class="btn-eliminar" onclick="eliminarConcepto('${id}')" aria-label="Eliminar concepto ${nombre}">Eliminar</button></td>
  `;
  bodyDistribucion.appendChild(fila);
  document.getElementById('nuevoConceptoNombre').value = '';
  document.getElementById('nuevoPorcentaje').value = '';
  actualizarTotales();
}

/**
 * Elimina un concepto personalizado
 */
function eliminarConcepto(id) {
  if (!confirm('¿Estás seguro de eliminar este concepto?')) {
    return;
  }
  const index = conceptosPersonalizados.findIndex(c => c.id === id);
  if (index !== -1) {
    conceptosPersonalizados.splice(index, 1);
  }
  const fila = bodyDistribucion.querySelector(`tr[data-concepto="${id}"]`);
  if (fila) {
    fila.remove();
  }
  actualizarTotales();
}

/**
 * Obtiene los datos de la tabla para exportar
 */
function obtenerDatosTabla() {
  const datos = {
    fecha: document.getElementById('fecha').textContent,
    columnas: [],
    filas: [],
    totales: {
      efectivo: [],
      transferencia: [],
      general: 0
    }
  };
  encabezado.querySelectorAll('th').forEach((th, index) => {
    const nombre = th.childNodes[0].textContent.trim();
    const codigoPUC = codigosPUC[index] || '';
    datos.columnas.push({ nombre, codigoPUC });
  });
  tbody.querySelectorAll('tr').forEach(fila => {
    const filaData = [];
    fila.querySelectorAll('td').forEach(celda => {
      const input = celda.querySelector('input[type="text"]');
      const checkbox = celda.querySelector('input[type="checkbox"]');
      const valor = parseFloat(input.value.replace(/\./g, '')) || 0;
      filaData.push({
        valor: valor,
        esTransferencia: checkbox.checked
      });
    });
    datos.filas.push(filaData);
  });
  const columnas = encabezado.children.length;
  const totalesEfectivo = Array(columnas).fill(0);
  const totalesTransferencia = Array(columnas).fill(0);
  tbody.querySelectorAll('tr').forEach(fila => {
    const celdas = fila.querySelectorAll('td');
    celdas.forEach((celda, i) => {
      const input = celda.querySelector('input[type="text"]');
      const checkbox = celda.querySelector('input[type="checkbox"]');
      const valor = parseFloat(input.value.replace(/\./g, '')) || 0;
      if (checkbox.checked) {
        totalesTransferencia[i] += valor;
      } else {
        totalesEfectivo[i] += valor;
      }
    });
  });
  datos.totales.efectivo = totalesEfectivo;
  datos.totales.transferencia = totalesTransferencia;
  datos.totales.general = [...totalesEfectivo, ...totalesTransferencia].reduce((a, b) => a + b, 0);
  return datos;
}

/**
 * Genera y descarga el PDF
 */
function descargarPDF() {
  const datos = obtenerDatosTabla();
  if (datos.totales.general === 0) {
    alert('No hay datos para generar el PDF');
    return;
  }
  const htmlPDF = generarHTMLPDF(datos);
  const opt = {
    margin: 0.3,
    filename: `registro_ingresos_${datos.fecha.replace(/\//g, '-')}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
  };
  html2pdf().set(opt).from(htmlPDF).save();
}

/**
 * Inicializar la primera fila al cargar la página
 */
agregarFila();

async function descargarExcel() {
  const datos = obtenerDatosTabla();

  if (datos.totales.general === 0) {
    alert('No hay datos para generar el Excel');
    return;
  }

  const workbook = new ExcelJS.Workbook();

  // 🎨 Paleta de colores institucional
  const colores = {
    verde: 'FF1B5E20',
    azulOscuro: 'FF0D47A1',
    grisClaro: 'FFF7F7F7',
    dorado: 'FFFFB300',
    blanco: 'FFFFFFFF',
    negro: 'FF000000'
  };

  // 🔲 Bordes elegantes
  const bordeFino = {
    top: { style: 'thin', color: { argb: 'FFCCCCCC' } },
    bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } },
    left: { style: 'thin', color: { argb: 'FFCCCCCC' } },
    right: { style: 'thin', color: { argb: 'FFCCCCCC' } }
  };

  // ==========================================
  // 🟩 HOJA 1: REGISTRO DE INGRESOS
  // ==========================================
  const hoja1 = workbook.addWorksheet('Ingresos', { properties: { tabColor: { argb: colores.verde } } });

  // 🏷️ Encabezado institucional
  hoja1.mergeCells('A1:D1');
  hoja1.getCell('A1').value = 'IGLESIA EN MONTERÍA';
  hoja1.getCell('A1').style = {
    font: { bold: true, size: 18, color: { argb: colores.blanco } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.verde } },
    alignment: { horizontal: 'center', vertical: 'middle' }
  };

  hoja1.mergeCells('A2:D2');
  hoja1.getCell('A2').value = 'REGISTRO DE INGRESOS';
  hoja1.getCell('A2').style = {
    font: { bold: true, size: 14, color: { argb: colores.blanco } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.azulOscuro } },
    alignment: { horizontal: 'center', vertical: 'middle' }
  };

  hoja1.addRow([]);
  hoja1.addRow(['Fecha del registro:', datos.fecha]).eachCell(c => {
    c.font = { italic: true, color: { argb: colores.negro } };
  });
  hoja1.addRow([]);

  // 🧱 Encabezados de tabla
  const encabezados = datos.columnas.map(col =>
    col.codigoPUC ? `${col.nombre} (${col.codigoPUC})` : col.nombre
  );
  const filaEncabezado = hoja1.addRow(encabezados);
  filaEncabezado.eachCell(c => {
    c.style = {
      font: { bold: true, color: { argb: colores.blanco } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.azulOscuro } },
      border: bordeFino,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
  });

  // 💰 Filas de datos (como números reales)
  datos.filas.forEach(filaData => {
    const fila = hoja1.addRow(
      filaData.map(cell => {
        const valor = Number(cell.valor) || 0;
        return valor;
      })
    );

    fila.eachCell((c, i) => {
      c.numFmt = '#,##0';
      c.style = {
        border: bordeFino,
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.grisClaro } },
        alignment: { horizontal: 'center', vertical: 'middle' }
      };
      if (filaData[i]?.esTransferencia) {
        c.font = { italic: true, color: { argb: colores.azulOscuro } };
      }
    });
  });

  hoja1.addRow([]);
  hoja1.addRow(['TOTALES']).eachCell(c => {
    c.font = { bold: true };
    c.alignment = { horizontal: 'center' };
  });

  // Totales con formato contable y colores
  const filaTotales = hoja1.addRow(
    datos.totales.efectivo.map((v, i) => v + datos.totales.transferencia[i])
  );
  filaTotales.eachCell(c => {
    c.numFmt = '$#,##0';
    c.style = {
      font: { bold: true, color: { argb: colores.negro } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.dorado } },
      border: bordeFino,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
  });

  hoja1.addRow([]);
  const filaTotalGeneral = hoja1.addRow(['TOTAL GENERAL', datos.totales.general]);
  filaTotalGeneral.eachCell(c => {
    c.numFmt = '$#,##0';
    c.style = {
      font: { bold: true, size: 12, color: { argb: colores.blanco } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.verde } },
      border: bordeFino,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
  });

  ajustarAnchoColumnas(hoja1);

  // ==========================================
  // 🟦 HOJA 2: DISTRIBUCIÓN DE INGRESOS
  // ==========================================
  const hoja2 = workbook.addWorksheet('Distribución', { properties: { tabColor: { argb: colores.azulOscuro } } });

  hoja2.mergeCells('A1:D1');
  hoja2.getCell('A1').value = 'DISTRIBUCIÓN DE INGRESOS';
  hoja2.getCell('A1').style = {
    font: { bold: true, size: 16, color: { argb: colores.blanco } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.azulOscuro } },
    alignment: { horizontal: 'center' }
  };

  hoja2.addRow(['Fecha del registro:', datos.fecha]);
  hoja2.addRow([]);
  const filaEnc2 = hoja2.addRow(['Concepto', 'Porcentaje', 'Monto Calculado', 'Monto Aproximado']);
  filaEnc2.eachCell(c => {
    c.style = {
      font: { bold: true, color: { argb: colores.blanco } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.verde } },
      border: bordeFino,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
  });

  // Extraer datos del DOM
  document.querySelectorAll('#bodyDistribucion tr').forEach(fila => {
    const celdas = fila.querySelectorAll('td');
    if (celdas.length >= 4) {
      const concepto = celdas[0].textContent.trim();
      const porcentaje = parseFloat(celdas[1].textContent.replace('%', '')) || 0;
      const montoCalc = parseFloat(celdas[2].textContent.replace(/[$.]/g, '')) || 0;
      const montoAprox = parseFloat(celdas[3].querySelector('input')?.value || '0');

      const filaNueva = hoja2.addRow([concepto, porcentaje, montoCalc, montoAprox]);
      filaNueva.eachCell((c, i) => {
        if (i > 1) c.numFmt = '$#,##0';
        c.style = {
          border: bordeFino,
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.grisClaro } },
          alignment: { horizontal: 'center', vertical: 'middle' }
        };
      });
    }
  });

  hoja2.addRow([]);

  const totalDist = parseFloat(document.getElementById('totalDistribucion').textContent.replace(/[$.]/g, '')) || 0;
  const saldo = parseFloat(document.getElementById('saldoRestante').textContent.replace(/[$.]/g, '')) || 0;

  hoja2.addRow(['Total Distribución', '', '', totalDist]).eachCell(c => {
    if (typeof c.value === 'number') c.numFmt = '$#,##0';
    c.style = {
      font: { bold: true },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.dorado } },
      border: bordeFino,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
  });

  hoja2.addRow(['Saldo Restante', '', '', saldo]).eachCell(c => {
    if (typeof c.value === 'number') c.numFmt = '$#,##0';
    c.style = {
      font: { bold: true, color: { argb: colores.blanco } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colores.verde } },
      border: bordeFino,
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
  });

  ajustarAnchoColumnas(hoja2);

  // ==========================================
  // 💾 DESCARGAR ARCHIVO
  // ==========================================
  const fecha = datos.fecha.replace(/\//g, '-');
  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer]), `registro_ingresos_${fecha}.xlsx`);

  // ===== Función auxiliar =====
  function ajustarAnchoColumnas(hoja) {
    hoja.columns.forEach(col => {
      let maxLength = 0;
      col.eachCell({ includeEmpty: true }, cell => {
        const value = cell.value ? cell.value.toString() : "";
        maxLength = Math.max(maxLength, value.length);
      });
      col.width = Math.min(maxLength + 5, 50);
    });
  }
}
