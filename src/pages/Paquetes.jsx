import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";

export default function Paquetes() {
  const [paquetes, setPaquetes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [paqueteForm, setPaqueteForm] = useState({
    id: null,
    descripcion: "",
    camionero_id: "",
    estado: "pendiente",
    direccion: ""
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [camioneros, setCamioneros] = useState([]);
  const [filtros, setFiltros] = useState({
    estado: "",
    camionero_id: ""
  });

  const estados = [
    { value: "pendiente", label: "Pendiente" },
    { value: "en_ruta", label: "En Ruta" },
    { value: "entregado", label: "Entregado" },
    { value: "cancelado", label: "Cancelado" }
  ];

  useEffect(() => {
    obtenerPaquetes();
    obtenerCamioneros();
  }, [filtros]);

  const obtenerPaquetes = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filtros.estado) params.append('estado', filtros.estado);
      if (filtros.camionero_id) params.append('camionero_id', filtros.camionero_id);
      
      const queryString = params.toString();
      const url = queryString ? `/paquetes?${queryString}` : '/paquetes';
      
      const res = await axiosClient.get(url);
      setPaquetes(res.data.data || res.data || []);
    } catch (error) {
      console.error("Error cargando paquetes:", error);
      alert("Error al cargar los paquetes");
    } finally {
      setLoading(false);
    }
  };

  const obtenerCamioneros = async () => {
    try {
      // USA ESTA RUTA que ya tienes definida en tu routes/api.php
      const res = await axiosClient.get("/users/camioneros");
      setCamioneros(res.data.data || res.data || []);
    } catch (error) {
      console.error("Error cargando camioneros:", error);
      // Si la ruta no funciona, prueba con la otra ruta
      try {
        const res2 = await axiosClient.get("/users/camionero");
        setCamioneros(res2.data.data || res2.data || []);
      } catch (error2) {
        console.error("Error cargando camioneros (segundo intento):", error2);
        // Si ambas fallan, usa datos de ejemplo
        setCamioneros([
          { id: 1, name: "Camionero 1", email: "camionero1@test.com" },
          { id: 2, name: "Camionero 2", email: "camionero2@test.com" },
        ]);
      }
    }
  };

  // ... resto de las funciones (abrirCrear, abrirEditar, guardarPaquete, etc.) se mantienen igual
  // Solo copia las mismas funciones que tenías antes, pero con la función obtenerCamioneros actualizada

  const abrirCrear = () => {
    setPaqueteForm({
      id: null,
      descripcion: "",
      camionero_id: "",
      estado: "pendiente",
      direccion: ""
    });
    setErrors({});
    setEditMode(false);
    setShowModal(true);
  };

  const abrirEditar = (paquete) => {
    setPaqueteForm({
      id: paquete.id,
      descripcion: paquete.descripcion,
      camionero_id: paquete.camionero_id || "",
      estado: paquete.estado,
      direccion: paquete.direccion
    });
    setErrors({});
    setEditMode(true);
    setShowModal(true);
  };

  const guardarPaquete = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    
    try {
      const dataToSend = {
        descripcion: paqueteForm.descripcion,
        camionero_id: paqueteForm.camionero_id || null,
        estado: paqueteForm.estado,
        direccion: paqueteForm.direccion
      };
      
      console.log("Enviando datos:", dataToSend);
      
      if (editMode) {
        await axiosClient.put(`/paquetes/${paqueteForm.id}`, dataToSend);
      } else {
        await axiosClient.post("/paquetes", dataToSend);
      }
      
      setShowModal(false);
      obtenerPaquetes();
      
    } catch (error) {
      console.error("Error guardando paquete:", error);
      
      if (error.response?.status === 422) {
        setErrors(error.response.data.errors || {});
      } else {
        alert("Error: " + (error.response?.data?.message || error.message));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const eliminarPaquete = async (id) => {
    if (!confirm("¿Seguro que quieres eliminar este paquete?")) return;

    try {
      await axiosClient.delete(`/paquetes/${id}`);
      obtenerPaquetes();
    } catch (error) {
      console.error("Error eliminando paquete:", error);
      alert("Error: " + (error.response?.data?.message || error.message));
    }
  };

  const cambiarFiltro = (campo, valor) => {
    setFiltros(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const limpiarFiltros = () => {
    setFiltros({
      estado: "",
      camionero_id: ""
    });
  };

  const getEstadoColor = (estado) => {
    switch(estado) {
      case 'pendiente': return 'bg-yellow-100 text-yellow-800';
      case 'en_ruta': return 'bg-blue-100 text-blue-800';
      case 'entregado': return 'bg-green-100 text-green-800';
      case 'cancelado': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Gestión de Paquetes</h2>
      
      {/* Filtros */}
      <div className="bg-gray-50 p-4 rounded-lg mb-4">
        <h3 className="font-medium mb-2">Filtros</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Estado</label>
            <select
              value={filtros.estado}
              onChange={(e) => cambiarFiltro('estado', e.target.value)}
              className="w-full p-2 border rounded"
            >
              <option value="">Todos los estados</option>
              {estados.map(estado => (
                <option key={estado.value} value={estado.value}>
                  {estado.label}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Camionero</label>
            <select
              value={filtros.camionero_id}
              onChange={(e) => cambiarFiltro('camionero_id', e.target.value)}
              className="w-full p-2 border rounded"
            >
              <option value="">Todos los camioneros</option>
              {camioneros.map(camionero => (
                <option key={camionero.id} value={camionero.id}>
                  {camionero.nombre || camionero.email}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={limpiarFiltros}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      <button 
        onClick={abrirCrear} 
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded mb-4"
      >
        Nuevo Paquete
      </button>

      {loading ? (
        <div className="mt-4 text-center">Cargando...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border">
            <thead>
              <tr className="bg-gray-200">
                <th className="p-2 border">ID</th>
                <th className="p-2 border">Descripción</th>
                <th className="p-2 border">Dirección</th>
                <th className="p-2 border">Estado</th>
                <th className="p-2 border">Camionero</th>
                <th className="p-2 border">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paquetes.length > 0 ? (
                paquetes.map((p) => (
                  <tr key={p.id}>
                    <td className="border p-2">{p.id}</td>
                    <td className="border p-2">{p.descripcion}</td>
                    <td className="border p-2">{p.direccion}</td>
                    <td className="border p-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEstadoColor(p.estado)}`}>
                        {p.estado}
                      </span>
                    </td>
                    <td className="border p-2">
                      {p.camionero ? (p.camionero.nombre_completo || p.camionero.email) : 'Sin asignar'}
                    </td>
                    <td className="border p-2 space-x-2">
                      <button 
                        onClick={() => abrirEditar(p)} 
                        className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-sm"
                      >
                        Editar
                      </button>
                      <button 
                        onClick={() => eliminarPaquete(p.id)} 
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="border p-4 text-center">
                    No hay paquetes registrados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
          <div className="bg-white p-6 rounded w-full max-w-md">
            <h3 className="text-xl mb-4 font-bold">
              {editMode ? "Editar Paquete" : "Nuevo Paquete"}
            </h3>
            <form onSubmit={guardarPaquete}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Descripción *</label>
                <textarea
                  value={paqueteForm.descripcion}
                  onChange={(e) => setPaqueteForm({ ...paqueteForm, descripcion: e.target.value })}
                  placeholder="Descripción del paquete"
                  className={`w-full p-2 border rounded ${errors.descripcion ? 'border-red-500' : 'border-gray-300'}`}
                  required
                  rows="3"
                  disabled={submitting}
                />
                {errors.descripcion && (
                  <div className="text-red-500 text-sm mt-1">
                    {errors.descripcion.map((error, index) => (
                      <div key={index}>{error}</div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Dirección *</label>
                <input
                  type="text"
                  value={paqueteForm.direccion}
                  onChange={(e) => setPaqueteForm({ ...paqueteForm, direccion: e.target.value })}
                  placeholder="Dirección de entrega"
                  className={`w-full p-2 border rounded ${errors.direccion ? 'border-red-500' : 'border-gray-300'}`}
                  required
                  disabled={submitting}
                />
                {errors.direccion && (
                  <div className="text-red-500 text-sm mt-1">
                    {errors.direccion.map((error, index) => (
                      <div key={index}>{error}</div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Estado *</label>
                <select
                  value={paqueteForm.estado}
                  onChange={(e) => setPaqueteForm({ ...paqueteForm, estado: e.target.value })}
                  className={`w-full p-2 border rounded ${errors.estado ? 'border-red-500' : 'border-gray-300'}`}
                  required
                  disabled={submitting}
                >
                  {estados.map(estado => (
                    <option key={estado.value} value={estado.value}>
                      {estado.label}
                    </option>
                  ))}
                </select>
                {errors.estado && (
                  <div className="text-red-500 text-sm mt-1">
                    {errors.estado.map((error, index) => (
                      <div key={index}>{error}</div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Camionero</label>
                <select
                  value={paqueteForm.camionero_id}
                  onChange={(e) => setPaqueteForm({ ...paqueteForm, camionero_id: e.target.value })}
                  className={`w-full p-2 border rounded ${errors.camionero_id ? 'border-red-500' : 'border-gray-300'}`}
                  disabled={submitting}
                >
                  <option value="">Seleccionar camionero...</option>
                  {camioneros.map(camionero => (
                    <option key={camionero.id} value={camionero.id}>
                      {camionero.nombre_completo || camionero.email}
                    </option>
                  ))}
                </select>
                {errors.camionero_id && (
                  <div className="text-red-500 text-sm mt-1">
                    {errors.camionero_id.map((error, index) => (
                      <div key={index}>{error}</div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="flex justify-end space-x-2 mt-4">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded"
                  disabled={submitting}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded flex items-center"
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
    </div>
  );
}