class DashboardProductividad {
  constructor() {
    this.tareas = this.cargarTareas();
    this.sesionesCompletadas = parseInt(localStorage.getItem('sesionesCompletadas')) || 0;
    this.tiempoEnfocado = parseInt(localStorage.getItem('tiempoEnfocado')) || 0;
    this.modoOscuro = localStorage.getItem('modoOscuro') === 'true';
    this.body = document.body;

    // Estado del temporizador
    this.temporizador = {
      activo: false,
      tiempoRestante: 25 * 60, // 25 minutos en segundos
      modo: 'trabajo', // 'trabajo' o 'descanso'
      intervalo: null
    };

    this.inicializar();
  }

  inicializar() {
    this.configurarEventListeners();
    this.actualizarInterfaz();
    this.aplicarModoOscuro();
  }

  // Gestión de tareas
  agregarTarea(tarea) {
    const nuevaTarea = {
      id: Date.now(),
      titulo: tarea.titulo,
      descripcion: tarea.descripcion || '',
      prioridad: tarea.prioridad || 'media',
      fechaLimite: tarea.fechaLimite || null,
      completada: false,
      fechaCreacion: new Date().toISOString()
    };

    this.tareas.push(nuevaTarea);
    this.guardarTareas();
    this.actualizarInterfaz();
    return nuevaTarea;
  }

  completarTarea(id) {
    const tarea = this.tareas.find(t => t.id === id);
    if (tarea && !tarea.completada) {
      tarea.completada = true;
      tarea.fechaCompletada = new Date().toISOString();
      this.guardarTareas();
      this.actualizarInterfaz();
      return true;
    }
    return false;
  }

  eliminarTarea(id) {
    const tareaElemento = document.querySelector(`[data-id='${id}']`);
    if (tareaElemento) {
      // 1. Añadir clase para la animación de salida
      tareaElemento.classList.add('fade-out');

      // 2. Esperar a que la animación termine para eliminar del DOM y de los datos
      tareaElemento.addEventListener('animationend', () => {
        this.tareas = this.tareas.filter(t => t.id !== id);
        this.guardarTareas();
        // No es necesario un re-render completo, solo actualizar estadísticas
        this.actualizarEstadisticas();
        // Si la lista queda vacía tras eliminar, mostrar el estado vacío
        if (this.tareas.length === 0) {
          this.actualizarListaTareas();
        }
      }, { once: true }); // El listener se ejecuta solo una vez
    }
  }

  // Temporizador Pomodoro
  iniciarTemporizador() {
    if (this.temporizador.activo) return;

    this.temporizador.activo = true;
    this.actualizarBotonesTemporizador();

    this.temporizador.intervalo = setInterval(() => {
      this.temporizador.tiempoRestante--;

      if (this.temporizador.tiempoRestante <= 0) {
        this.completarSesion();
      } else {
        this.actualizarDisplayTemporizador();
      }
    }, 1000);
  }

  pausarTemporizador() {
    this.temporizador.activo = false;
    clearInterval(this.temporizador.intervalo);
    this.actualizarBotonesTemporizador();
  }

  cambiarModoTemporizador(modo) {
    this.temporizador.modo = modo;
    this.temporizador.tiempoRestante = modo === 'trabajo' ? 25 * 60 : 5 * 60;
    this.actualizarDisplayTemporizador();
    this.actualizarBotonesModo();

    // Si estaba activo, reiniciar
    if (this.temporizador.activo) {
      this.pausarTemporizador();
    }
  }

  completarSesion() {
    this.pausarTemporizador();

    if (this.temporizador.modo === 'trabajo') {
      this.sesionesCompletadas++;
      this.tiempoEnfocado += 25;
      try {
        localStorage.setItem('sesionesCompletadas', this.sesionesCompletadas);
        localStorage.setItem('tiempoEnfocado', this.tiempoEnfocado);
      } catch (error) {
        console.error('Error al guardar datos de la sesión en localStorage:', error);
        this.mostrarNotificacion('Error: No se pudo guardar el progreso de la sesión.');
      }

      // Notificación
      this.mostrarNotificacion('¡Sesión de trabajo completada! Toma un descanso de 5 minutos.');

      // Cambiar automáticamente a descanso
      setTimeout(() => {
        this.cambiarModoTemporizador('descanso');
      }, 1000);
    } else {
      this.mostrarNotificacion('¡Descanso terminado! Listo para trabajar.');
      setTimeout(() => {
        this.cambiarModoTemporizador('trabajo');
      }, 1000);
    }

    this.actualizarInterfaz();
  }

  mostrarNotificacion(mensaje) {
    // Crear notificación temporal
    const notificacion = document.createElement('div');
    notificacion.className = 'notificacion';
    notificacion.textContent = mensaje;

    document.body.appendChild(notificacion);

    // Animar entrada
    setTimeout(() => notificacion.classList.add('visible'), 100);

    // Remover después de 3 segundos
    setTimeout(() => {
      notificacion.classList.remove('visible');
      setTimeout(() => notificacion.remove(), 300);
    }, 3000);
  }

  // Modo oscuro
  toggleModoOscuro() {
    this.modoOscuro = !this.modoOscuro;
    try {
      localStorage.setItem('modoOscuro', this.modoOscuro);
    } catch (error) {
      console.error('Error al guardar el modo oscuro en localStorage:', error);
      this.mostrarNotificacion('Error: No se pudo guardar la preferencia de tema.');
    }
    this.aplicarModoOscuro();
  }

  // Persistencia
  cargarTareas() {
    try {
      const tareasGuardadas = localStorage.getItem('tareas');
      return tareasGuardadas ? JSON.parse(tareasGuardadas) : [];
    } catch (error) {
      console.error('Error al cargar o parsear las tareas desde localStorage:', error);
      this.mostrarNotificacion('Advertencia: No se pudieron cargar las tareas guardadas.');
      return []; // Devuelve un array vacío para que la app no se rompa.
    }
  }

  guardarTareas() {
    try {
      localStorage.setItem('tareas', JSON.stringify(this.tareas));
    } catch (error) {
      console.error('Error al guardar tareas en localStorage:', error);
      this.mostrarNotificacion('Error: No se pudieron guardar las tareas. El almacenamiento puede estar lleno.');
    }
  }

  configurarEventListeners() {
    // Botón modo oscuro
    document.getElementById('btn-modo-oscuro').addEventListener('click', () => {
      this.toggleModoOscuro();
    });

    // Modal de nueva tarea
    const btnAgregarTarea = document.getElementById('btn-agregar-tarea');
    const modal = document.getElementById('modal-tarea');
    const btnCerrarModal = document.getElementById('btn-cerrar-modal');
    const btnCancelar = document.getElementById('btn-cancelar');
    const formularioTarea = document.querySelector('.formulario-tarea');

    btnAgregarTarea.addEventListener('click', () => {
      modal.classList.add('visible');
    });

    [btnCerrarModal, btnCancelar].forEach(btn => {
      btn.addEventListener('click', () => {
        modal.classList.remove('visible');
        formularioTarea.reset();
      });
    });

    // Cerrar modal haciendo click fuera
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('visible');
        formularioTarea.reset();
      }
    });

    // Submit formulario tarea
    formularioTarea.addEventListener('submit', (e) => {
      e.preventDefault();

      const titulo = document.getElementById('titulo-tarea').value.trim();
      const descripcion = document.getElementById('descripcion-tarea').value.trim();
      const prioridad = document.getElementById('prioridad-tarea').value;
      const fechaLimite = document.getElementById('fecha-limite').value;

      if (titulo) {
        this.agregarTarea({
          titulo,
          descripcion,
          prioridad,
          fechaLimite: fechaLimite || null
        });

        modal.classList.remove('visible');
        formularioTarea.reset();
      }
    });

    // Filtros de tareas
    document.querySelectorAll('.filtros-tareas button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filtros-tareas button').forEach(b => b.classList.remove('filtro-activo'));
        btn.classList.add('filtro-activo');
        this.filtrarTareas(btn.dataset.filtro);
      });
    });

    // Controles del temporizador
    document.getElementById('btn-iniciar').addEventListener('click', () => {
      this.iniciarTemporizador();
    });

    document.getElementById('btn-pausar').addEventListener('click', () => {
      this.pausarTemporizador();
    });

    document.getElementById('btn-reiniciar').addEventListener('click', () => {
      this.pausarTemporizador();
      this.temporizador.tiempoRestante = this.temporizador.modo === 'trabajo' ? 25 * 60 : 5 * 60;
      this.actualizarDisplayTemporizador();
    });

    // Modos del temporizador
    document.querySelectorAll('[data-modo]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.cambiarModoTemporizador(btn.dataset.modo);
      });
    });

    // Event Delegation para la lista de tareas
    document.getElementById('lista-tareas').addEventListener('click', (e) => {
      const tareaElemento = e.target.closest('.item-tarea');
      if (!tareaElemento) return;

      const tareaId = parseInt(tareaElemento.dataset.id);

      // Click en el checkbox para completar tarea
      if (e.target.matches('.checkbox-tarea')) {
        this.completarTarea(tareaId);
      }

      // Click en el botón para eliminar tarea
      if (e.target.matches('.btn-eliminar')) {
        if (confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
          this.eliminarTarea(tareaId);
        }
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch(e.key) {
          case 'n':
            e.preventDefault();
            btnAgregarTarea.click();
            break;
          case 'd':
            e.preventDefault();
            this.toggleModoOscuro();
            break;
        }
      }
    });
  }

  actualizarInterfaz() {
    this.actualizarEstadisticas();
    this.actualizarListaTareas();
    //this.actualizarTemporizador();
  }

  actualizarEstadisticas() {
    const tareasCompletadas = this.tareas.filter(t => t.completada);
    const tiempoFormateado = Math.floor(this.tiempoEnfocado / 60) + 'h ' + (this.tiempoEnfocado % 60) + 'm';

    document.getElementById('tareas-completadas').textContent = tareasCompletadas.length;
    document.getElementById('tiempo-enfocado').textContent = tiempoFormateado;
    document.getElementById('sesiones-hoy').textContent = this.sesionesCompletadas;
    document.getElementById('racha-actual').textContent = this.calcularRachaActual(tareasCompletadas); // Placeholder para racha actual
  }

  calcularRachaActual(tareasCompletadas) {
    if (tareasCompletadas.length === 0) return 0;

    // 1. Obtener fechas únicas de completado, ignorando la hora.
    const fechasUnicas = [...new Set(tareasCompletadas.map(t => new Date(t.fechaCompletada).setHours(0, 0, 0, 0)))];
    
    // 2. Ordenar las fechas de más reciente a más antigua.
    fechasUnicas.sort((a, b) => b - a);

    let racha = 0;
    const hoy = new Date().setHours(0, 0, 0, 0);
    const ayer = new Date(hoy).setDate(new Date(hoy).getDate() - 1);

    // 3. Comprobar si hay tareas completadas hoy o ayer para iniciar la racha.
    if (fechasUnicas[0] === hoy || fechasUnicas[0] === ayer) {
      racha = 1;
      for (let i = 0; i < fechasUnicas.length - 1; i++) {
        const fechaActual = new Date(fechasUnicas[i]);
        const fechaSiguiente = new Date(fechasUnicas[i + 1]);
        
        // Calcular la diferencia en días
        const diferenciaMilisegundos = fechaActual - fechaSiguiente;
        const diferenciaDias = Math.round(diferenciaMilisegundos / (1000 * 60 * 60 * 24));

        if (diferenciaDias === 1) {
          racha++;
        } else {
          break; // La racha se rompe
        }
      }
    }
    return racha;
  }

  actualizarListaTareas(filtro = 'todas') {
    const listaTareas = document.getElementById('lista-tareas');
    listaTareas.innerHTML = '';

    let tareasFiltradas = this.tareas;

    switch(filtro) {
      case 'pendientes':
        tareasFiltradas = this.tareas.filter(t => !t.completada);
        break;
      case 'completadas':
        tareasFiltradas = this.tareas.filter(t => t.completada);
        break;
    }

    if (tareasFiltradas.length === 0) {
      listaTareas.innerHTML = '<div class="empty-state"><p>🎯 No hay tareas en esta categoría.</p></div>';
      return;
    }

    tareasFiltradas.forEach(tarea => {
      const elementoTarea = crearElementoTarea(tarea);
      listaTareas.appendChild(elementoTarea);
    });
  }

  filtrarTareas(filtro) {
    this.actualizarListaTareas(filtro);
  }

  actualizarDisplayTemporizador() {
    const minutos = Math.floor(this.temporizador.tiempoRestante / 60);
    const segundos = this.temporizador.tiempoRestante % 60;
    const tiempoFormateado = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;

    document.getElementById('tiempo-restante').textContent = tiempoFormateado;
  }

  actualizarBotonesTemporizador() {
    const btnIniciar = document.getElementById('btn-iniciar');
    const btnPausar = document.getElementById('btn-pausar');

    btnIniciar.disabled = this.temporizador.activo;
    btnPausar.disabled = !this.temporizador.activo;
  }

  actualizarBotonesModo() {
    document.querySelectorAll('[data-modo]').forEach(btn => {
      btn.classList.toggle('modo-activo', btn.dataset.modo === this.temporizador.modo);
    });
  }

  aplicarModoOscuro() {
    document.body.classList.toggle('modo-oscuro', this.modoOscuro);
    const btn = document.getElementById('btn-modo-oscuro');
    btn.textContent = this.modoOscuro === false ? '☀️' : '🌙';
    btn.setAttribute('aria-label', this.modoOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    if(this.modoOscuro === false){
      this.body.removeAttribute('dark-mode');
    }else{
      this.body.setAttribute('dark-mode', 'dark');
    }
  }
}
// Inicializar la aplicación
const dashboard = new DashboardProductividad();

// Funciones de utilidad para el DOM
function crearElementoTarea(tarea) {
  const div = document.createElement('div');
  div.className = `item-tarea ${tarea.completada ? 'completada' : ''}`;
  div.dataset.id = tarea.id; // Añadir data-id para identificar la tarea
  div.setAttribute('role', 'listitem');

  const prioridadClase = `prioridad-${tarea.prioridad}`;
  const iconoPrioridad = {
    alta: '🔴',
    media: '🟡',
    baja: '🟢'
  };

  div.innerHTML = `
    <div class="contenido-tarea">
      <input type="checkbox" class="checkbox-tarea" ${tarea.completada ? 'checked' : ''} aria-label="Marcar como completada">
      <div class="detalles-tarea">
        <h4 class="titulo-tarea">${tarea.titulo}</h4>
        ${tarea.descripcion ? `<p class="descripcion-tarea">${tarea.descripcion}</p>` : ''}
        <div class="meta-tarea">
          <span class="prioridad ${prioridadClase}">${iconoPrioridad[tarea.prioridad]} ${tarea.prioridad}</span>
          ${tarea.fechaLimite ? `<span class="fecha-limite">📅 ${formatearFecha(tarea.fechaLimite)}</span>` : ''}
        </div>
      </div>
    </div>
    <button class="btn-eliminar" aria-label="Eliminar tarea">🗑️</button>
  `;

  return div;
}

function formatearFecha(fechaString) {
  const fecha = new Date(fechaString);
  return fecha.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short'
  });
}
