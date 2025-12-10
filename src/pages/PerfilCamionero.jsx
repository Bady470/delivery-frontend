import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";

export default function PerfilCamionero() {
  const navigate = useNavigate();
  const [camionero, setCamionero] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estados para la entrega de paquetes
  const [showEntregarModal, setShowEntregarModal] = useState(false);
  const [showConfirmarEntrega, setShowConfirmarEntrega] = useState(false);
  const [showCambiarEstadoModal, setShowCambiarEstadoModal] = useState(false);
  const [paqueteEntregar, setPaqueteEntregar] = useState(null);
  const [paqueteConfirmar, setPaqueteConfirmar] = useState(null);
  const [paqueteCambiarEstado, setPaqueteCambiarEstado] = useState(null);
  const [observaciones, setObservaciones] = useState("");
  const [nuevoEstado, setNuevoEstado] = useState("en_ruta");
  const [entregando, setEntregando] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [accionError, setAccionError] = useState(null);
  
  // Estados para filtros y paginación
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);
  const [paquetesPorPagina] = useState(10);
  const [ordenarPor, setOrdenarPor] = useState('fecha_desc');
  
  const [estadisticas, setEstadisticas] = useState({
    total_paquetes: 0,
    pendientes: 0,
    en_ruta: 0,
    entregados: 0,
    cancelados: 0,
    total_camiones: 0
  });

  // Estados posibles para los paquetes
  const estadosPermitidos = [
    { value: 'pendiente', label: 'Pendiente', color: 'yellow' },
    { value: 'en_ruta', label: 'En Ruta', color: 'blue' },
    { value: 'entregado', label: 'Entregado', color: 'green' },
    { value: 'cancelado', label: 'Cancelado', color: 'red' }
  ];

  useEffect(() => {
    obtenerMiPerfil();
  }, []);

  const obtenerMiPerfil = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Primero obtenemos el usuario logueado
      const resUsuario = await axiosClient.get("/me");
      const usuario = resUsuario.data;
      
      if (!usuario || usuario.role !== 'camionero') {
        setError("Esta sección es solo para camioneros");
        return;
      }
      
      // Obtener el perfil completo del camionero
      const resPerfil = await axiosClient.get(`/camionero/${usuario.id}/info`);
      
      if (resPerfil.data && resPerfil.data.success) {
        const datos = resPerfil.data.data || resPerfil.data;
        
        if (datos.camionero) {
          setCamionero(datos.camionero);
        } else if (datos) {
          setCamionero(datos);
        }
        
        if (datos.estadisticas) {
          setEstadisticas(datos.estadisticas);
        }
      } else {
        setError(resPerfil.data?.message || "Error al cargar el perfil");
      }
      
    } catch (error) {
      console.error("Error obteniendo perfil:", error);
      
      if (error.response?.status === 401) {
        setError("No estás autenticado. Por favor inicia sesión.");
      } else if (error.response?.status === 403) {
        setError("No tienes permiso para acceder a esta sección.");
      } else if (error.response?.status === 404) {
        setError("Perfil no encontrado.");
      } else if (error.response?.status === 500) {
        setError(`Error del servidor: ${error.response?.data?.error || error.response?.data?.message || 'Error interno'}`);
      } else {
        setError("Error de conexión. Verifica tu internet e intenta de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  };

  const iniciarEntrega = (paquete) => {
    setPaqueteConfirmar(paquete);
    setShowConfirmarEntrega(true);
  };

  const confirmarEntrega = () => {
    setShowConfirmarEntrega(false);
    abrirModalEntregar(paqueteConfirmar);
  };

  const abrirModalEntregar = (paquete) => {
    setPaqueteEntregar(paquete);
    setObservaciones("");
    setAccionError(null);
    setShowEntregarModal(true);
  };

  const abrirModalCambiarEstado = (paquete) => {
    setPaqueteCambiarEstado(paquete);
    setNuevoEstado(paquete.estado); // Establecer el estado actual por defecto
    setObservaciones("");
    setAccionError(null);
    setShowCambiarEstadoModal(true);
  };

  const marcarComoEntregado = async () => {
    if (!paqueteEntregar) return;
    
    try {
      setEntregando(true);
      setAccionError(null);
      
      const response = await axiosClient.put(`/paquetes/${paqueteEntregar.id}/entregar`, {
        observaciones: observaciones.trim() || null
      });
      
      if (response.data && response.data.success) {
        alert("¡Paquete marcado como entregado exitosamente!");
        setShowEntregarModal(false);
        await obtenerMiPerfil();
        setPaginaActual(1);
      } else {
        setAccionError(response.data?.message || "Error al marcar como entregado");
      }
      
    } catch (error) {
      console.error("Error detallado marcando como entregado:", error);
      
      if (error.response?.status === 403) {
        setAccionError("No tienes permiso para marcar este paquete como entregado.");
      } else if (error.response?.status === 404) {
        setAccionError("El paquete no fue encontrado.");
      } else if (error.response?.status === 422) {
        setAccionError("El paquete no está en estado 'en ruta' o hay un error de validación.");
      } else if (error.response?.status === 500) {
        const errorData = error.response?.data;
        setAccionError(`Error del servidor: ${errorData?.error || errorData?.message || 'Error interno'}`);
      } else {
        setAccionError("Error de conexión. Intenta de nuevo.");
      }
    } finally {
      setEntregando(false);
    }
  };

  const cambiarEstadoPaquete = async () => {
    if (!paqueteCambiarEstado) return;
    
    try {
      setCambiandoEstado(true);
      setAccionError(null);
      
      // Si el nuevo estado es "entregado", usar el endpoint especial de entrega
      if (nuevoEstado === 'entregado') {
        const response = await axiosClient.put(`/paquetes/${paqueteCambiarEstado.id}/entregar`, {
          observaciones: observaciones.trim() || null
        });
        
        if (response.data && response.data.success) {
          alert("¡Paquete marcado como entregado exitosamente!");
          setShowCambiarEstadoModal(false);
          await obtenerMiPerfil();
          setPaginaActual(1);
        } else {
          setAccionError(response.data?.message || "Error al cambiar estado");
        }
      } else {
        // Para otros estados, usar un endpoint general de actualización
        const response = await axiosClient.put(`/paquetes/${paqueteCambiarEstado.id}/actualizar-estado`, {
          estado: nuevoEstado,
          observaciones: observaciones.trim() || null
        });
        
        if (response.data && response.data.success) {
          alert(`¡Estado cambiado a "${getEstadoTexto(nuevoEstado)}" exitosamente!`);
          setShowCambiarEstadoModal(false);
          await obtenerMiPerfil();
          setPaginaActual(1);
        } else {
          setAccionError(response.data?.message || "Error al cambiar estado");
        }
      }
      
    } catch (error) {
      console.error("Error cambiando estado:", error);
      
      if (error.response?.status === 403) {
        setAccionError("No tienes permiso para cambiar el estado de este paquete.");
      } else if (error.response?.status === 404) {
        setAccionError("El paquete no fue encontrado.");
      } else if (error.response?.status === 422) {
        setAccionError("Error de validación. Verifica los datos.");
      } else if (error.response?.status === 500) {
        const errorData = error.response?.data;
        setAccionError(`Error del servidor: ${errorData?.error || errorData?.message || 'Error interno'}`);
      } else {
        setAccionError("Error de conexión. Intenta de nuevo.");
      }
    } finally {
      setCambiandoEstado(false);
    }
  };

  const getCamionesAsignados = () => {
    if (!camionero || !camionero.camiones) return [];
    if (Array.isArray(camionero.camiones)) return camionero.camiones;
    if (camionero.camiones && camionero.camiones.data) return camionero.camiones.data;
    return [];
  };

  const getPaquetesAsignados = () => {
    if (!camionero || !camionero.paquetes) return [];
    if (Array.isArray(camionero.paquetes)) return camionero.paquetes;
    if (camionero.paquetes && camionero.paquetes.data) return camionero.paquetes.data;
    return [];
  };

  const getPaquetesFiltrados = () => {
    let paquetes = getPaquetesAsignados();
    
    // Aplicar filtro de búsqueda
    if (busqueda) {
      paquetes = paquetes.filter(paquete => 
        paquete.descripcion?.toLowerCase().includes(busqueda.toLowerCase()) ||
        paquete.direccion?.toLowerCase().includes(busqueda.toLowerCase()) ||
        paquete.id?.toString().includes(busqueda) ||
        paquete.observaciones?.toLowerCase().includes(busqueda.toLowerCase())
      );
    }
    
    // Aplicar filtro de estado
    if (filtroEstado !== 'todos') {
      paquetes = paquetes.filter(paquete => paquete.estado === filtroEstado);
    }
    
    // Aplicar ordenamiento
    paquetes.sort((a, b) => {
      switch(ordenarPor) {
        case 'fecha_desc':
          return new Date(b.created_at) - new Date(a.created_at);
        case 'fecha_asc':
          return new Date(a.created_at) - new Date(b.created_at);
        case 'id_desc':
          return b.id - a.id;
        case 'id_asc':
          return a.id - b.id;
        default:
          return new Date(b.created_at) - new Date(a.created_at);
      }
    });
    
    return paquetes;
  };

  const getPaquetesPaginaActual = () => {
    const paquetesFiltrados = getPaquetesFiltrados();
    const indexUltimoPaquete = paginaActual * paquetesPorPagina;
    const indexPrimerPaquete = indexUltimoPaquete - paquetesPorPagina;
    return paquetesFiltrados.slice(indexPrimerPaquete, indexUltimoPaquete);
  };

  const formatFecha = (fecha) => {
    if (!fecha) return 'No especificada';
    try {
      const fechaObj = new Date(fecha);
      return fechaObj.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return String(fecha);
    }
  };

  const getEstadoColor = (estado) => {
    switch(estado) {
      case 'pendiente': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'en_ruta': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'entregado': return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelado': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getEstadoIcon = (estado) => {
    switch(estado) {
      case 'pendiente': return '⏳';
      case 'en_ruta': return '🚚';
      case 'entregado': return '✅';
      case 'cancelado': return '❌';
      default: return '📦';
    }
  };

  const getEstadoTexto = (estado) => {
    switch(estado) {
      case 'pendiente': return 'Pendiente';
      case 'en_ruta': return 'En Ruta';
      case 'entregado': return 'Entregado';
      case 'cancelado': return 'Cancelado';
      default: return estado;
    }
  };

  const getNombreCompleto = () => {
    if (!camionero) return '';
    if (camionero.nombre_completo) return camionero.nombre_completo;
    return `${camionero.nombre || ''} ${camionero.apellido || ''}`.trim();
  };

  const totalPaginas = Math.ceil(getPaquetesFiltrados().length / paquetesPorPagina);
  const paquetesPaginaActual = getPaquetesPaginaActual();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-center items-center h-96">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
              <p className="mt-4 text-lg text-gray-600">Cargando tu perfil...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-6 mt-6">
            <div className="text-center py-8">
              <div className="text-red-500 text-5xl mb-4">⚠️</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Error</h2>
              <div className="bg-red-50 border border-red-200 rounded p-4 mb-4">
                <p className="text-red-700">{error}</p>
              </div>
              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => navigate('/')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium"
                >
                  Ir al Inicio
                </button>
                <button
                  onClick={obtenerMiPerfil}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-medium"
                >
                  Reintentar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!camionero) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">No se pudo cargar la información del perfil.</p>
            <button
              onClick={obtenerMiPerfil}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
            >
              Intentar de nuevo
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Mi Perfil - Camionero</h1>
              <p className="text-gray-600 mt-1">
                Bienvenido, <span className="font-semibold">{getNombreCompleto()}</span>
              </p>
              <div className="flex items-center mt-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 mr-2">
                  ID: {camionero.id}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                  {estadisticas.en_ruta} paquete{estadisticas.en_ruta !== 1 ? 's' : ''} en ruta
                </span>
              </div>
            </div>
            <div className="mt-4 md:mt-0 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
              <button
                onClick={obtenerMiPerfil}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                </svg>
                Actualizar
              </button>
              <button
                onClick={() => navigate('/')}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg"
              >
                Volver al Inicio
              </button>
            </div>
          </div>
        </div>

        {/* Información Personal */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">📋 Información Personal</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Nombre</p>
                <p className="font-medium">{camionero.nombre || 'No especificado'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Apellido</p>
                <p className="font-medium">{camionero.apellido || 'No especificado'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium">{camionero.email}</p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Teléfono</p>
                <p className="font-medium">{camionero.telefono || 'No especificado'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Licencia</p>
                <p className="font-medium">{camionero.licencia || 'No especificada'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Documento</p>
                <p className="font-medium">{camionero.doc || 'No especificado'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg mr-3">
                <span className="text-blue-600 text-xl">📦</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total</p>
                <p className="text-2xl font-bold">{estadisticas.total_paquetes}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg mr-3">
                <span className="text-green-600 text-xl">✅</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Entregados</p>
                <p className="text-2xl font-bold">{estadisticas.entregados}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg mr-3">
                <span className="text-yellow-600 text-xl">⏳</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Pendientes</p>
                <p className="text-2xl font-bold">{estadisticas.pendientes}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg mr-3">
                <span className="text-blue-600 text-xl">🚚</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">En Ruta</p>
                <p className="text-2xl font-bold">{estadisticas.en_ruta}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg mr-3">
                <span className="text-purple-600 text-xl">🚛</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Camiones</p>
                <p className="text-2xl font-bold">{estadisticas.total_camiones}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Paquetes Asignados */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center mb-4 md:mb-0">
                <span className="mr-2">📦</span>
                Mis Paquetes Asignados
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({getPaquetesAsignados().length})
                </span>
              </h2>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Filtrar:</span>
                  <select
                    value={filtroEstado}
                    onChange={(e) => {
                      setFiltroEstado(e.target.value);
                      setPaginaActual(1);
                    }}
                    className="border rounded-lg p-2 text-sm"
                  >
                    <option value="todos">Todos los estados</option>
                    <option value="pendiente">Pendientes</option>
                    <option value="en_ruta">En ruta</option>
                    <option value="entregado">Entregados</option>
                    <option value="cancelado">Cancelados</option>
                  </select>
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Ordenar:</span>
                  <select
                    value={ordenarPor}
                    onChange={(e) => {
                      setOrdenarPor(e.target.value);
                      setPaginaActual(1);
                    }}
                    className="border rounded-lg p-2 text-sm"
                  >
                    <option value="fecha_desc">Más recientes</option>
                    <option value="fecha_asc">Más antiguos</option>
                    <option value="id_desc">ID descendente</option>
                    <option value="id_asc">ID ascendente</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="mt-4">
              <input
                type="text"
                placeholder="Buscar paquetes por ID, descripción, dirección..."
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setPaginaActual(1);
                }}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                {getPaquetesFiltrados().length} paquete{getPaquetesFiltrados().length !== 1 ? 's' : ''} encontrados
              </p>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            {paquetesPaginaActual.length > 0 ? (
              <>
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b">
                      <th className="p-4 text-left font-medium text-gray-700">ID</th>
                      <th className="p-4 text-left font-medium text-gray-700">Descripción</th>
                      <th className="p-4 text-left font-medium text-gray-700">Dirección</th>
                      <th className="p-4 text-left font-medium text-gray-700">Estado</th>
                      <th className="p-4 text-left font-medium text-gray-700">Fecha</th>
                      <th className="p-4 text-left font-medium text-gray-700">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paquetesPaginaActual.map((paquete) => (
                      <tr key={paquete.id} className="border-b hover:bg-gray-50">
                        <td className="p-4 font-medium">#{paquete.id}</td>
                        <td className="p-4">
                          <div>
                            <p className="font-medium">{paquete.descripcion}</p>
                            {paquete.observaciones && (
                              <p className="text-sm text-gray-600 mt-1">
                                <span className="font-medium">Obs:</span> {paquete.observaciones}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <p>{paquete.direccion}</p>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getEstadoColor(paquete.estado)}`}>
                            {getEstadoIcon(paquete.estado)} {getEstadoTexto(paquete.estado)}
                          </span>
                          {paquete.fecha_entrega && paquete.estado === 'entregado' && (
                            <p className="text-xs text-gray-500 mt-1">
                              Entregado: {formatFecha(paquete.fecha_entrega)}
                            </p>
                          )}
                        </td>
                        <td className="p-4">
                          <p className="text-sm">{formatFecha(paquete.created_at)}</p>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-2">
                            {paquete.estado === 'en_ruta' && (
                              <button
                                onClick={() => iniciarEntrega(paquete)}
                                className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg flex items-center text-xs"
                              >
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                </svg>
                                Entregar
                              </button>
                            )}
                            
                            {/* Botón para cambiar estado */}
                            <button
                              onClick={() => abrirModalCambiarEstado(paquete)}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg flex items-center text-xs"
                            >
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                              </svg>
                              Cambiar Estado
                            </button>
                            
                            {paquete.estado === 'entregado' && (
                              <span className="text-xs text-green-600 flex items-center px-2 py-1">
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                </svg>
                                Entregado
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Paginación */}
                {totalPaginas > 1 && (
                  <div className="px-6 py-4 border-t border-gray-200">
                    <div className="flex justify-between items-center">
                      <div className="text-sm text-gray-600">
                        Mostrando {Math.min(paquetesPaginaActual.length, paquetesPorPagina)} de {getPaquetesFiltrados().length} paquetes
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setPaginaActual(paginaActual - 1)}
                          disabled={paginaActual === 1}
                          className="px-4 py-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
                        >
                          Anterior
                        </button>
                        <div className="flex items-center space-x-1">
                          {Array.from({ length: Math.min(totalPaginas, 5) }, (_, i) => {
                            let pageNum;
                            if (totalPaginas <= 5) {
                              pageNum = i + 1;
                            } else if (paginaActual <= 3) {
                              pageNum = i + 1;
                            } else if (paginaActual >= totalPaginas - 2) {
                              pageNum = totalPaginas - 4 + i;
                            } else {
                              pageNum = paginaActual - 2 + i;
                            }
                            
                            return (
                              <button
                                key={pageNum}
                                onClick={() => setPaginaActual(pageNum)}
                                className={`w-10 h-10 flex items-center justify-center rounded-lg ${
                                  paginaActual === pageNum
                                    ? 'bg-blue-600 text-white'
                                    : 'border hover:bg-gray-50'
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          onClick={() => setPaginaActual(paginaActual + 1)}
                          disabled={paginaActual >= totalPaginas}
                          className="px-4 py-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
                        >
                          Siguiente
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <div className="text-gray-400 text-6xl mb-4">📦</div>
                {busqueda || filtroEstado !== 'todos' ? (
                  <>
                    <p className="text-gray-600 text-lg">No se encontraron paquetes</p>
                    <p className="text-gray-500 mt-2">
                      No hay paquetes que coincidan con tu búsqueda o filtro
                    </p>
                    <button
                      onClick={() => {
                        setBusqueda('');
                        setFiltroEstado('todos');
                        setPaginaActual(1);
                      }}
                      className="mt-4 text-blue-600 hover:text-blue-800"
                    >
                      Limpiar filtros
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-gray-600 text-lg">No tienes paquetes asignados</p>
                    <p className="text-gray-500 mt-2">Espera a que te asignen paquetes para entregar</p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Camiones Asignados */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            🚚 Mis Camiones Asignados ({getCamionesAsignados().length})
          </h2>
          
          {getCamionesAsignados().length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {getCamionesAsignados().map((camion) => (
                <div key={camion.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg mr-4">
                      <span className="text-blue-600 text-xl">🚛</span>
                    </div>
                    <div>
                      <p className="font-bold text-lg">{camion.placa}</p>
                      <p className="text-gray-600">{camion.modelo}</p>
                      <p className="text-sm text-gray-500">
                        Capacidad: {camion.capacidad_kg || 'N/A'} kg
                      </p>
                      {camion.pivot && camion.pivot.fecha_asignacion && (
                        <p className="text-xs text-gray-500 mt-1">
                          Asignado: {formatFecha(camion.pivot.fecha_asignacion)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <div className="text-gray-400 text-5xl mb-3">🚚</div>
              <p className="text-lg">No tienes camiones asignados</p>
              <p className="text-sm text-gray-500 mt-1">
                Contacta con el administrador para que te asigne camiones
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de confirmación para entrega */}
      {showConfirmarEntrega && paqueteConfirmar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-800">Confirmar Entrega</h3>
            </div>
            <div className="p-6">
              <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="font-medium">Paquete #{paqueteConfirmar.id}</p>
                <p className="text-gray-700">{paqueteConfirmar.descripcion}</p>
                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-medium">Dirección:</span> {paqueteConfirmar.direccion}
                </p>
              </div>
              <p className="mb-6 text-gray-700">
                ¿Estás seguro de que deseas marcar este paquete como entregado?
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowConfirmarEntrega(false)}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmarEntrega}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                >
                  Sí, continuar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para cambiar estado del paquete */}
      {showCambiarEstadoModal && paqueteCambiarEstado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800">
                Cambiar Estado del Paquete
              </h3>
              <button
                onClick={() => setShowCambiarEstadoModal(false)}
                className="text-gray-400 hover:text-gray-600"
                disabled={cambiandoEstado}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              {accionError && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-700">{accionError}</p>
                </div>
              )}
              
              <div className="mb-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <p className="font-medium">Paquete #{paqueteCambiarEstado.id}</p>
                  <p className="text-gray-700">{paqueteCambiarEstado.descripcion}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    <span className="font-medium">Dirección:</span> {paqueteCambiarEstado.direccion}
                  </p>
                  <div className="mt-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getEstadoColor(paqueteCambiarEstado.estado)}`}>
                      Estado actual: {getEstadoTexto(paqueteCambiarEstado.estado)}
                    </span>
                  </div>
                </div>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nuevo Estado
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {estadosPermitidos.map((estado) => (
                      <button
                        key={estado.value}
                        onClick={() => setNuevoEstado(estado.value)}
                        className={`p-3 rounded-lg border-2 text-center transition-all ${
                          nuevoEstado === estado.value
                            ? `border-${estado.color}-500 bg-${estado.color}-50`
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex flex-col items-center">
                          <span className="text-lg mb-1">{getEstadoIcon(estado.value)}</span>
                          <span className="font-medium">{estado.label}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Observaciones (opcional)
                  </label>
                  <textarea
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej: Razón del cambio de estado, detalles de entrega, etc."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows="3"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Estas observaciones quedarán registradas en el sistema
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowCambiarEstadoModal(false)}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  disabled={cambiandoEstado}
                >
                  Cancelar
                </button>
                <button
                  onClick={cambiarEstadoPaquete}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center"
                  disabled={cambiandoEstado}
                >
                  {cambiandoEstado ? (
                    <>
                      <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Procesando...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                      </svg>
                      Cambiar Estado
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para marcar como entregado (solo para estado "entregado") */}
      {showEntregarModal && paqueteEntregar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800">
                Marcar como Entregado
              </h3>
              <button
                onClick={() => setShowEntregarModal(false)}
                className="text-gray-400 hover:text-gray-600"
                disabled={entregando}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              {accionError && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-700">{accionError}</p>
                </div>
              )}
              
              <div className="mb-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <p className="font-medium">Paquete #{paqueteEntregar.id}</p>
                  <p className="text-gray-700">{paqueteEntregar.descripcion}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    <span className="font-medium">Dirección:</span> {paqueteEntregar.direccion}
                  </p>
                  <div className="mt-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getEstadoColor(paqueteEntregar.estado)}`}>
                      Estado actual: {getEstadoTexto(paqueteEntregar.estado)}
                    </span>
                  </div>
                </div>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Observaciones (opcional)
                  </label>
                  <textarea
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej: Entregado en recepción, cliente firmó recibido, entregado a vecino, etc."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows="4"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Estas observaciones quedarán registradas en el sistema
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowEntregarModal(false)}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  disabled={entregando}
                >
                  Cancelar
                </button>
                <button
                  onClick={marcarComoEntregado}
                  className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center"
                  disabled={entregando}
                >
                  {entregando ? (
                    <>
                      <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Procesando...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                      </svg>
                      Confirmar Entrega
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}