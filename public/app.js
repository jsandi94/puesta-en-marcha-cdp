// ---------- STEPPER ----------
const steps = Array.from(document.querySelectorAll('.step'));
const contents = Array.from(document.querySelectorAll('.step-content'));
const btnPrev = document.getElementById('btnPrev');
const btnNext = document.getElementById('btnNext');
const btnSubmit = document.getElementById('btnSubmit');
const form = document.getElementById('puestamarcha-form');
const fotosInput = document.getElementById('fotos');
const fotosError = document.getElementById('fotos-error');
const messageEl = document.getElementById('message');
const fotosRefrigeracionInput = document.getElementById('fotos_refrigeracion');
const fotosRefrigeracionError = document.getElementById('fotos-refrigeracion-error');
const fotoVacioInput = document.getElementById('foto_vacio');
const fotoVacioError = document.getElementById('foto-vacio-error');

let currentStep = 0;

function updateStepUI() {
  steps.forEach((step, idx) => {
    step.classList.remove('active', 'completed');
    if (idx === currentStep) step.classList.add('active');
    if (idx < currentStep) step.classList.add('completed');
  });

  contents.forEach((c, idx) => {
    c.classList.toggle('active', idx === currentStep);
  });

  btnPrev.disabled = currentStep === 0;
  if (currentStep === contents.length - 1) {
    btnNext.style.display = 'none';
    btnSubmit.style.display = 'inline-flex';
  } else {
    btnNext.style.display = 'inline-flex';
    btnSubmit.style.display = 'none';
  }
}

function validateCurrentStep() {
  const currentContent = contents[currentStep];
  const inputs = currentContent.querySelectorAll('input, select, textarea');
  for (const input of inputs) {
    if (input.hasAttribute('required') && !input.value) {
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
  }
  return true;
}

btnNext.addEventListener('click', () => {
  if (!validateCurrentStep()) {
    messageEl.textContent = 'Por favor complete los campos obligatorios antes de continuar.';
    messageEl.style.color = 'var(--danger)';
    return;
  }
  messageEl.textContent = '';
  if (currentStep < contents.length - 1) {
    currentStep++;
    updateStepUI();
  }
});

btnPrev.addEventListener('click', () => {
  if (currentStep > 0) {
    currentStep--;
    updateStepUI();
  }
});

// ---------- FIRMA (TÉCNICO) ----------
const canvas = document.getElementById('signatureCanvas');
const clearSignatureBtn = document.getElementById('clearSignature');
const firmaError = document.getElementById('firma-error');
const ctx = canvas.getContext('2d');

let drawing = false;
let hasSignature = false;

function getMousePos(canvasEl, e) {
  const rect = canvasEl.getBoundingClientRect();
  const scaleX = canvasEl.width / rect.width;
  const scaleY = canvasEl.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

function getTouchPos(canvasEl, e) {
  const rect = canvasEl.getBoundingClientRect();
  const scaleX = canvasEl.width / rect.width;
  const scaleY = canvasEl.height / rect.height;
  return {
    x: (e.touches[0].clientX - rect.left) * scaleX,
    y: (e.touches[0].clientY - rect.top) * scaleY
  };
}

// Mouse técnico
canvas.addEventListener('mousedown', (e) => {
  e.preventDefault();
  const pos = getMousePos(canvas, e);
  drawing = true;
  hasSignature = true;
  firmaError.style.display = 'none';
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
});

canvas.addEventListener('mousemove', (e) => {
  if (!drawing) return;
  e.preventDefault();
  const pos = getMousePos(canvas, e);
  ctx.lineTo(pos.x, pos.y);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
});

canvas.addEventListener('mouseup', (e) => {
  if (!drawing) return;
  e.preventDefault();
  drawing = false;
});

canvas.addEventListener('mouseleave', () => {
  drawing = false;
});

// Touch técnico
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const pos = getTouchPos(canvas, e);
  drawing = true;
  hasSignature = true;
  firmaError.style.display = 'none';
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (!drawing) return;
  e.preventDefault();
  const pos = getTouchPos(canvas, e);
  ctx.lineTo(pos.x, pos.y);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  drawing = false;
}, { passive: false });

// Botón borrar firma técnico
clearSignatureBtn.addEventListener('click', () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  hasSignature = false;
});

// ---------- FIRMA (CLIENTE / USUARIO FINAL) ----------
const canvasCliente = document.getElementById('signatureCanvasCliente');
const clearSignatureClienteBtn = document.getElementById('clearSignatureCliente');
const firmaClienteError = document.getElementById('firma-cliente-error');
const ctxCliente = canvasCliente.getContext('2d');

let drawingCliente = false;
let hasSignatureCliente = false;

// Mouse cliente
canvasCliente.addEventListener('mousedown', (e) => {
  e.preventDefault();
  const pos = getMousePos(canvasCliente, e);
  drawingCliente = true;
  hasSignatureCliente = true;
  firmaClienteError.style.display = 'none';
  ctxCliente.beginPath();
  ctxCliente.moveTo(pos.x, pos.y);
});

canvasCliente.addEventListener('mousemove', (e) => {
  if (!drawingCliente) return;
  e.preventDefault();
  const pos = getMousePos(canvasCliente, e);
  ctxCliente.lineTo(pos.x, pos.y);
  ctxCliente.strokeStyle = '#000';
  ctxCliente.lineWidth = 2;
  ctxCliente.lineCap = 'round';
  ctxCliente.stroke();
});

canvasCliente.addEventListener('mouseup', (e) => {
  if (!drawingCliente) return;
  e.preventDefault();
  drawingCliente = false;
});

canvasCliente.addEventListener('mouseleave', () => {
  drawingCliente = false;
});

// Touch cliente
canvasCliente.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const pos = getTouchPos(canvasCliente, e);
  drawingCliente = true;
  hasSignatureCliente = true;
  firmaClienteError.style.display = 'none';
  ctxCliente.beginPath();
  ctxCliente.moveTo(pos.x, pos.y);
}, { passive: false });

canvasCliente.addEventListener('touchmove', (e) => {
  if (!drawingCliente) return;
  e.preventDefault();
  const pos = getTouchPos(canvasCliente, e);
  ctxCliente.lineTo(pos.x, pos.y);
  ctxCliente.strokeStyle = '#000';
  ctxCliente.lineWidth = 2;
  ctxCliente.lineCap = 'round';
  ctxCliente.stroke();
}, { passive: false });

canvasCliente.addEventListener('touchend', (e) => {
  e.preventDefault();
  drawingCliente = false;
}, { passive: false });

// Botón borrar firma cliente
clearSignatureClienteBtn.addEventListener('click', () => {
  ctxCliente.clearRect(0, 0, canvasCliente.width, canvasCliente.height);
  hasSignatureCliente = false;
});

// ---------- ENVÍO DEL FORMULARIO ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  messageEl.textContent = '';

  // Validación fotos refrigeración
  if (!fotosRefrigeracionInput.files || fotosRefrigeracionInput.files.length === 0) {
    fotosRefrigeracionError.style.display = 'block';
    fotosRefrigeracionInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  } else {
    fotosRefrigeracionError.style.display = 'none';
  }

  // Validación fotos evidencia
  if (fotosInput.files.length === 0) {
    fotosError.style.display = 'block';
    fotosInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  } else {
    fotosError.style.display = 'none';
  }

  // Validación foto vacuómetro
  if (!fotoVacioInput.files || fotoVacioInput.files.length === 0) {
    fotoVacioError.style.display = 'block';
    fotoVacioInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  } else {
    fotoVacioError.style.display = 'none';
  }

  // Validación firmas
  if (!hasSignature) {
    firmaError.style.display = 'block';
    canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  } else {
    firmaError.style.display = 'none';
  }

  if (!hasSignatureCliente) {
    firmaClienteError.style.display = 'block';
    canvasCliente.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  } else {
    firmaClienteError.style.display = 'none';
  }

  const formData = new FormData(form);
  const dataUrlTecnico = canvas.toDataURL('image/png');
  const dataUrlCliente = canvasCliente.toDataURL('image/png');

  formData.append('firma', dataUrlTecnico);
  formData.append('firma_cliente', dataUrlCliente);

  messageEl.textContent = 'Enviando formulario...';
  messageEl.style.color = '#727b88';

  try {
    const res = await fetch('/api/puestamarcha', {
      method: 'POST',
      body: formData
    });

    if (!res.ok) throw new Error('Error en el servidor');

    messageEl.textContent = 'Formulario enviado correctamente. Se ha generado y enviado el PDF al correo de soporte.';
    messageEl.style.color = 'green';
    form.reset();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasSignature = false;
    ctxCliente.clearRect(0, 0, canvasCliente.width, canvasCliente.height);
    hasSignatureCliente = false;
    fotosError.style.display = 'none';
    fotosRefrigeracionError.style.display = 'none';
    fotoVacioError.style.display = 'none';
    currentStep = 0;
    updateStepUI();
  } catch (err) {
    console.error(err);
    messageEl.textContent = 'Hubo un error al enviar el formulario. Verifique la conexión o contacte al administrador.';
    messageEl.style.color = 'var(--danger)';
  }
});

// inicializar UI
updateStepUI();
