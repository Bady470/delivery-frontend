import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";

export default function Camioneros() {
  const [camioneros, setCamioneros] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [camioneroForm, setCamioneroForm] = useState({
    id: null,
    nombre: "",
    apellido: "",
    email: "",
    password: "",
    password_confirmation: "",
    telefono: "",
    fecha_nac: "",
    licencia: "",
    doc: "",
    role: "camionero"
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Estados para la gestión de camiones (muchos a muchos)
  const [showGestionarCamiones, setShowGestionarCamiones] = useState(false);
  const [camionesSeleccionados, setCamionesSeleccionados] = useState([]);
  const [camionesDisponibles, setCamionesDisponibles] = useState([]);
  const [camioneroGestionar, setCamioneroGestionar] = useState(null);

  useEffect(() => {
    obtenerCamioneros();
    obtenerCamionesDisponibles();
  }, []);

  const obtenerCamioneros = async () => {
    try {
      setLoading(true);
      console.log("Obteniendo camioneros...");
      
      const res = await axiosClient.get("/camioneros");
      console.log("Camioneros recibidos:", res.data);
      
      // Manejar diferentes formatos de respuesta
      if (res.data && Array.isArray(res.data)) {
        setCamioneros(res.data);
      } else if (res.data && res.data.data) {
        setCamioneros(res.data.data);
      } else {
        setCamioneros([]);
      }
      
    } catch (error) {
      console.error("Error cargando camioneros:", error);
      alert("Error al cargar los camioneros");
      setCamioneros([]);
    } finally {
      setLoading(false);
    }
  };

  const obtenerCamionesDisponibles = async () => {
    try {
      const res = await axiosClient.get("/camiones");
      console.log("Camiones disponibles:", res.data);
      
      if (res.data && Array.isArray(res.data)) {
        setCamionesDisponibles(res.data);
      } else if (res.data && res.data.data) {
        setCamionesDisponibles(res.data.data);
      } else {
        setCamionesDisponibles([]);
      }
    } catch (error) {
      console.error("Error cargando camiones:", error);
      setCamionesDisponibles([]);
    }
  };

  const abrirCrear = () => {
    setCamioneroForm({
      id: null,
      nombre: "",
      apellido: "",
      email: "",
      password: "",
      password_confirmation: "",
      telefono: "",
      fecha_nac: "",
      licencia: "",
      doc: "",
      role: "camionero"
    });
    setErrors({});
    setEditMode(false);
    setShowModal(true);
  };

  const abrirEditar = (camionero) => {
    setCamioneroForm({
      id: camionero.id,
      nombre: camionero.nombre || "",
      apellido: camionero.apellido || "",
      email: camionero.email,
      password: "",
      password_confirmation: "",
      telefono: camionero.telefono || "",
      fecha_nac: camionero.fecha_nac || "",
      licencia: camionero.licencia || "",
      doc: camionero.doc || "",
      role: camionero.role || "camionero"
    });
    setErrors({});
    setEditMode(true);
    setShowModal(true);
  };

  const abrirGestionarCamiones = (camionero) => {
    setCamioneroGestionar(camionero);
    
    // Cargar los camiones que ya tiene asignados
    const camionesAsignadosIds = camionero.camiones 
      ? camionero.camiones.map(c => c.id)
      : [];
    
    setCamionesSeleccionados(camionesAsignadosIds);
    setShowGestionarCamiones(true);
  };

  const guardarCamionero = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    
    try {
      const dataToSend = { ...camioneroForm };
      
      // En edición, la contraseña es opcional
      if (editMode && !dataToSend.password) {
        delete dataToSend.password;
        delete dataToSend.password_confirmation;
      }
      
      console.log("Enviando datos:", dataToSend);
      
      let response;
      if (editMode) {
        response = await axiosClient.put(`/users/camionero/${camioneroForm.id}`, dataToSend);
      } else {
        response = await axiosClient.post("/users/camionero", dataToSend);
      }
      
      console.log("Respuesta:", response.data);
      
      setShowModal(false);
      alert(`Camionero ${editMode ? 'actualizado' : 'creado'} correctamente`);
      obtenerCamioneros();
      
    } catch (error) {
      console.error("Error guardando camionero:", error);
      
      if (error.response?.status === 422) {
        setErrors(error.response.data.errors || {});
        alert("Error de validación. Revisa los campos.");
      } else {
        alert("Error: " + (error.response?.data?.message || error.message));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const eliminarCamionero = async (id) => {
    if (!confirm("¿Seguro que quieres eliminar este camionero? Se eliminarán todas sus asignaciones de camiones.")) return;

    try {
      await axiosClient.delete(`/users/camionero/${id}`);
      alert("Camionero eliminado correctamente");
      obtenerCamioneros();
    } catch (error) {
      console.error("Error eliminando camionero:", error);
      alert("Error: " + (error.response?.data?.message || error.message));
    }
  };

  const gestionarCamiones = async () => {
    if (!camioneroGestionar) return;

    try {
      // Enviar la lista de IDs de camiones seleccionados
      const response = await axiosClient.post(`/users/camionero/${camioneroGestionar.id}/asignar-camion`, {
        camiones: camionesSeleccionados // Array de IDs
      });
      
      console.log("Respuesta asignación:", response.data);
      
      alert("Camiones asignados correctamente");
      setShowGestionarCamiones(false);
      obtenerCamioneros(); // Actualizar la lista
      
    } catch (error) {
      console.error("Error asignando camiones:", error);
      alert("Error: " + (error.response?.data?.message || error.message));
    }
  };

  const toggleCamionSeleccionado = (camionId) => {
    setCamionesSeleccionados(prev => {
      if (prev.includes(camionId)) {
        // Si ya está seleccionado, quitarlo
        return prev.filter(id => id !== camionId);
      } else {
        // Si no está seleccionado, agregarlo
        return [...prev, camionId];
      }
    });
  };

  const formatFecha = (fecha) => {
    if (!fecha) return 'No especificada';
    try {
      return new Date(fecha).toLocaleDateString('es-ES');
    } catch (e) {
      return fecha;
    }
  };

  const getNombreCompleto = (camionero) => {
    if (camionero.nombre_completo) {
      return camionero.nombre_completo;
    } else if (camionero.nombre && camionero.apellido) {
      return `${camionero.nombre} ${camionero.apellido}`;
    } else if (camionero.nombre) {
      return camionero.nombre;
    } else if (camionero.name) {
      return camionero.name;
    } else {
      return camionero.email || `Camionero ${camionero.id}`;
    }
  };

  // Obtener camiones asignados para un camionero
  const getCamionesAsignados = (camionero) => {
    if (!camionero.camiones || !Array.isArray(camionero.camiones)) {
      return [];
    }
    return camionero.camiones;
  };

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Gestión de Camioneros</h2>
      
      <div className="flex justify-between items-center mb-4">
        <button 
          onClick={abrirCrear} 
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
        >
          Nuevo Camionero
        </button>
        
        <button 
          onClick={obtenerCamioneros} 
          className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded flex items-center"
          disabled={loading}
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Cargando...
            </>
          ) : (
            "⟳ Actualizar"
          )}
        </button>
      </div>

      {loading && camioneros.length === 0 ? (
        <div className="mt-8 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-gray-600">Cargando camioneros...</p>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="p-3 text-left font-medium text-gray-700">ID</th>
                <th className="p-3 text-left font-medium text-gray-700">Nombre</th>
                <th className="p-3 text-left font-medium text-gray-700">Email</th>
                <th className="p-3 text-left font-medium text-gray-700">Teléfono</th>
                <th className="p-3 text-left font-medium text-gray-700">Licencia</th>
                <th className="p-3 text-left font-medium text-gray-700">Fecha Nac.</th>
                <th className="p-3 text-left font-medium text-gray-700">Camiones</th>
                <th className="p-3 text-left font-medium text-gray-700">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {camioneros.length > 0 ? (
                camioneros.map((c) => (
                  <tr key={c.id} className="border-b hover:bg-gray-50">
                    <td className="p-3">{c.id}</td>
                    <td className="p-3 font-medium">
                      {getNombreCompleto(c)}
                    </td>
                    <td className="p-3">{c.email}</td>
                    <td className="p-3">{c.telefono || '-'}</td>
                    <td className="p-3">{c.licencia || '-'}</td>
                    <td className="p-3">{formatFecha(c.fecha_nac)}</td>
                    <td className="p-3">
                      {getCamionesAsignados(c).length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {getCamionesAsignados(c).map(camion => (
                            <span 
                              key={camion.id}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                              title={`${camion.placa} - ${camion.modelo}`}
                            >
                              ✓ {camion.placa}
                            </span>
                          ))}
                          <span className="text-xs text-gray-500 ml-1">
                            ({getCamionesAsignados(c).length})
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Sin camiones
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        <button 
                          onClick={() => abrirEditar(c)} 
                          className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-sm flex items-center"
                          title="Editar camionero"
                        >
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                          </svg>
                          Editar
                        </button>
                        
                        <button 
                          onClick={() => abrirGestionarCamiones(c)} 
                          className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm flex items-center"
                          title="Gestionar camiones"
                        >
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                          </svg>
                          Camiones
                        </button>
                        
                        <button 
                          onClick={() => eliminarCamionero(c.id)} 
                          className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm flex items-center"
                          title="Eliminar camionero"
                        >
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                          </svg>
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-gray-500">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
                      </svg>
                      <p className="text-lg font-medium">No hay camioneros registrados</p>
                      <p className="text-sm mt-1">Crea tu primer camionero haciendo clic en "Nuevo Camionero"</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          
          {camioneros.length > 0 && (
            <div className="p-3 bg-gray-50 border-t text-sm text-gray-600">
              Total: {camioneros.length} camionero{camioneros.length !== 1 ? 's' : ''}
              {camioneros.filter(c => getCamionesAsignados(c).length === 0).length > 0 && (
                <span className="ml-4">
                  {camioneros.filter(c => getCamionesAsignados(c).length === 0).length} sin camiones asignados
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal para crear/editar camionero */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">
                {editMode ? "Editar Camionero" : "Nuevo Camionero"}
              </h3>
              <button 
                onClick={() => setShowModal(false)} 
                className="text-gray-500 hover:text-gray-700"
                disabled={submitting}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            
            <form onSubmit={guardarCamionero}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Nombre *</label>
                    <input
                      type="text"
                      value={camioneroForm.nombre}
                      onChange={(e) => setCamioneroForm({ ...camioneroForm, nombre: e.target.value })}
                      placeholder="Nombre"
                      className={`w-full p-2 border rounded ${errors.nombre ? 'border-red-500' : 'border-gray-300'}`}
                      required
                      disabled={submitting}
                    />
                    {errors.nombre && (
                      <div className="text-red-500 text-sm mt-1">
                        {errors.nombre.map((error, index) => (
                          <div key={index}>{error}</div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-1">Apellido *</label>
                    <input
                      type="text"
                      value={camioneroForm.apellido}
                      onChange={(e) => setCamioneroForm({ ...camioneroForm, apellido: e.target.value })}
                      placeholder="Apellido"
                      className={`w-full p-2 border rounded ${errors.apellido ? 'border-red-500' : 'border-gray-300'}`}
                      required
                      disabled={submitting}
                    />
                    {errors.apellido && (
                      <div className="text-red-500 text-sm mt-1">
                        {errors.apellido.map((error, index) => (
                          <div key={index}>{error}</div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-1">Email *</label>
                    <input
                      type="email"
                      value={camioneroForm.email}
                      onChange={(e) => setCamioneroForm({ ...camioneroForm, email: e.target.value })}
                      placeholder="correo@ejemplo.com"
                      className={`w-full p-2 border rounded ${errors.email ? 'border-red-500' : 'border-gray-300'}`}
                      required
                      disabled={submitting}
                    />
                    {errors.email && (
                      <div className="text-red-500 text-sm mt-1">
                        {errors.email.map((error, index) => (
                          <div key={index}>{error}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Contraseña {editMode ? '(opcional)' : '*'}
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={camioneroForm.password}
                        onChange={(e) => setCamioneroForm({ ...camioneroForm, password: e.target.value })}
                        placeholder={editMode ? "Nueva contraseña" : "Contraseña"}
                        className={`w-full p-2 border rounded ${errors.password ? 'border-red-500' : 'border-gray-300'}`}
                        required={!editMode}
                        disabled={submitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-2 text-gray-600 hover:text-gray-800"
                      >
                        {showPassword ? "🙈" : "👁️"}
                      </button>
                    </div>
                    {errors.password && (
                      <div className="text-red-500 text-sm mt-1">
                        {errors.password.map((error, index) => (
                          <div key={index}>{error}</div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-1">Confirmar Contraseña {editMode ? '(opcional)' : '*'}</label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={camioneroForm.password_confirmation}
                      onChange={(e) => setCamioneroForm({ ...camioneroForm, password_confirmation: e.target.value })}
                      placeholder="Confirmar contraseña"
                      className={`w-full p-2 border rounded ${errors.password_confirmation ? 'border-red-500' : 'border-gray-300'}`}
                      required={!editMode}
                      disabled={submitting}
                    />
                    {errors.password_confirmation && (
                      <div className="text-red-500 text-sm mt-1">
                        {errors.password_confirmation.map((error, index) => (
                          <div key={index}>{error}</div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-1">Teléfono</label>
                    <input
                      type="tel"
                      value={camioneroForm.telefono}
                      onChange={(e) => setCamioneroForm({ ...camioneroForm, telefono: e.target.value })}
                      placeholder="Número de teléfono"
                      className={`w-full p-2 border rounded ${errors.telefono ? 'border-red-500' : 'border-gray-300'}`}
                      disabled={submitting}
                    />
                    {errors.telefono && (
                      <div className="text-red-500 text-sm mt-1">
                        {errors.telefono.map((error, index) => (
                          <div key={index}>{error}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Fecha de Nacimiento</label>
                  <input
                    type="date"
                    value={camioneroForm.fecha_nac}
                    onChange={(e) => setCamioneroForm({ ...camioneroForm, fecha_nac: e.target.value })}
                    className={`w-full p-2 border rounded ${errors.fecha_nac ? 'border-red-500' : 'border-gray-300'}`}
                    disabled={submitting}
                  />
                  {errors.fecha_nac && (
                    <div className="text-red-500 text-sm mt-1">
                      {errors.fecha_nac.map((error, index) => (
                        <div key={index}>{error}</div>
                      ))}
                    </div>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Licencia</label>
                  <input
                    type="text"
                    value={camioneroForm.licencia}
                    onChange={(e) => setCamioneroForm({ ...camioneroForm, licencia: e.target.value })}
                    placeholder="Número de licencia"
                    className={`w-full p-2 border rounded ${errors.licencia ? 'border-red-500' : 'border-gray-300'}`}
                    disabled={submitting}
                  />
                  {errors.licencia && (
                    <div className="text-red-500 text-sm mt-1">
                      {errors.licencia.map((error, index) => (
                        <div key={index}>{error}</div>
                      ))}
                    </div>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Documento</label>
                  <input
                    type="text"
                    value={camioneroForm.doc}
                    onChange={(e) => setCamioneroForm({ ...camioneroForm, doc: e.target.value })}
                    placeholder="DNI, Cédula, etc."
                    className={`w-full p-2 border rounded ${errors.doc ? 'border-red-500' : 'border-gray-300'}`}
                    disabled={submitting}
                  />
                  {errors.doc && (
                    <div className="text-red-500 text-sm mt-1">
                      {errors.doc.map((error, index) => (
                        <div key={index}>{error}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 mt-6 pt-4 border-t">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  disabled={submitting}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded flex items-center"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Guardando...
                    </>
                  ) : (
                    "Guardar"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para gestionar camiones (muchos a muchos) */}
      {showGestionarCamiones && camioneroGestionar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">
                Gestionar Camiones - {getNombreCompleto(camioneroGestionar)}
              </h3>
              <button 
                onClick={() => setShowGestionarCamiones(false)} 
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            
            <div className="mb-4 p-3 bg-blue-50 rounded">
              <p className="font-medium">Selecciona los camiones que este camionero puede manejar:</p>
              <p className="text-sm text-gray-600 mt-1">
                Puedes seleccionar múltiples camiones (relación muchos a muchos)
              </p>
            </div>
            
            <div className="mb-4">
              <p className="text-sm font-medium mb-2">
                Camiones seleccionados: {camionesSeleccionados.length}
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {camionesDisponibles.map(camion => (
                  <div 
                    key={camion.id}
                    className={`border rounded p-3 cursor-pointer transition-all ${
                      camionesSeleccionados.includes(camion.id)
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    onClick={() => toggleCamionSeleccionado(camion.id)}
                  >
                    <div className="flex items-center">
                      <div className={`w-5 h-5 border rounded flex items-center justify-center mr-3 ${
                        camionesSeleccionados.includes(camion.id)
                          ? 'border-green-500 bg-green-500 text-white'
                          : 'border-gray-400'
                      }`}>
                        {camionesSeleccionados.includes(camion.id) && '✓'}
                      </div>
                      <div>
                        <p className="font-medium">{camion.placa}</p>
                        <p className="text-sm text-gray-600">{camion.modelo}</p>
                        <p className="text-xs text-gray-500">ID: {camion.id}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {camionesDisponibles.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p>No hay camiones disponibles</p>
                  <p className="text-sm mt-1">Primero crea algunos camiones en la sección de Camiones</p>
                </div>
              )}
            </div>
            
            <div className="flex justify-end space-x-2 mt-4 pt-4 border-t">
              <button 
                type="button" 
                onClick={() => setShowGestionarCamiones(false)} 
                className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
              >
                Cancelar
              </button>
              <button 
                onClick={gestionarCamiones}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
              >
                Guardar Asignaciones
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}